import { test, expect, type Page } from '@playwright/test';

interface DeviceProfile {
  name: string;
  portrait: { width: number; height: number };
  landscape: { width: number; height: number };
}

const IPAD_PROFILES: DeviceProfile[] = [
  {
    name: 'iPad Air 11"',
    portrait: { width: 820, height: 1180 },
    landscape: { width: 1180, height: 820 },
  },
  {
    name: 'iPad Pro 11"',
    portrait: { width: 834, height: 1194 },
    landscape: { width: 1194, height: 834 },
  },
  {
    name: 'iPad Pro 13"',
    portrait: { width: 1024, height: 1366 },
    landscape: { width: 1366, height: 1024 },
  },
  {
    name: 'iPad 9.7"/10.2"',
    portrait: { width: 768, height: 1024 },
    landscape: { width: 1024, height: 768 },
  },
];

async function rotateTo(page: Page, size: { width: number; height: number }) {
  await page.setViewportSize(size);
  await page.evaluate(() => {
    window.dispatchEvent(new Event('orientationchange'));
    window.dispatchEvent(new Event('resize'));
  });
  // Allow ResizeObserver + post-rotation settle frames to complete
  await page.waitForTimeout(360);
}

async function assertStableViewport(page: Page, label: string) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    scrollX: window.scrollX,
    appHeight: document.documentElement.style.getPropertyValue('--app-height'),
    innerHeight: window.innerHeight,
  }));

  expect(
    metrics.scrollWidth,
    `Horizontal overflow on ${label}: scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`,
  ).toBeLessThanOrEqual(metrics.clientWidth);
  expect(metrics.scrollX, `Non-zero scrollX after rotation on ${label}`).toBe(0);
  expect(metrics.appHeight, `--app-height should match innerHeight on ${label}`).toBe(
    `${metrics.innerHeight}px`,
  );
}

async function assertHeaderSingleLine(page: Page, label: string) {
  const brand = page.locator('header a', { hasText: 'Drink & Deal' }).first();
  const brandTitle = brand.locator('span', { hasText: 'Drink & Deal' }).first();
  const brandBox = await brandTitle.boundingBox();
  expect(brandBox, `Brand title missing on ${label}`).not.toBeNull();
  // Single-line font-serif text-xl is ~20–24px tall; wrapped 2-line text is >= 38px
  expect(brandBox!.height, `Header brand wrapped onto 2 lines on ${label}`).toBeLessThan(34);

  const header = page.locator('header').first();
  const headerBox = await header.boundingBox();
  const navLinks = page.locator('header nav[aria-label="เมนูเลือกเกม"] a');
  const count = await navLinks.count();
  expect(count).toBeGreaterThanOrEqual(5);

  for (let i = 0; i < count; i++) {
    const linkBox = await navLinks.nth(i).boundingBox();
    expect(linkBox).not.toBeNull();
    expect(linkBox!.x + linkBox!.width).toBeLessThanOrEqual(headerBox!.x + headerBox!.width + 1);
  }
}

test.describe('iPad Pro & iPad Air — Live Portrait <-> Landscape Orientation Stability', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.clear();
    });
  });

  for (const device of IPAD_PROFILES) {
    test(`${device.name}: Home + AppHeader survive repeated portrait <-> landscape switches without wrap or overlap`, async ({
      page,
    }) => {
      const pageErrors: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.setViewportSize(device.portrait);
      await page.goto('/', { waitUntil: 'networkidle' });

      const verifyHomeHeroNoOverlap = async (orientationLabel: string) => {
        await assertStableViewport(page, `${device.name} / (${orientationLabel})`);
        await assertHeaderSingleLine(page, `${device.name} / (${orientationLabel})`);

        const headingBox = await page.getByRole('heading', { level: 1 }).boundingBox();
        const vignette = page.locator('section [aria-hidden="true"] .ivory-stock').first();
        const vignetteBox = await vignette.boundingBox();
        expect(headingBox).not.toBeNull();
        expect(vignetteBox).not.toBeNull();
        expect(
          headingBox!.x + headingBox!.width,
          `Hero heading overlapped vignette on ${device.name} (${orientationLabel})`,
        ).toBeLessThanOrEqual(vignetteBox!.x + 12);
      };

      await verifyHomeHeroNoOverlap('portrait-initial');
      await rotateTo(page, device.landscape);
      await verifyHomeHeroNoOverlap('landscape-1');
      await rotateTo(page, device.portrait);
      await verifyHomeHeroNoOverlap('portrait-2');
      await rotateTo(page, device.landscape);
      await verifyHomeHeroNoOverlap('landscape-2');

      expect(pageErrors).toEqual([]);
    });
  }

  test('iPad Air & iPad Pro 11": Shot Roulette auto-dismisses mobile Settings Sheet on portrait -> landscape rotation and keeps state intact', async ({
    page,
  }) => {
    for (const device of IPAD_PROFILES.filter((d) => d.portrait.width < 1024)) {
      await page.setViewportSize(device.portrait);
      await page.goto('/shots', { waitUntil: 'networkidle' });
      await assertStableViewport(page, `${device.name} /shots portrait`);
      await assertHeaderSingleLine(page, `${device.name} /shots portrait`);

      // Open mobile Settings Sheet in portrait
      await page.getByRole('button', { name: /ตั้งค่า · 12 แก้ว · 2 กับดัก/ }).click();
      const sheet = page.getByRole('dialog');
      await expect(sheet.getByText('ตั้งค่าถาดแก้ว')).toBeVisible();
      await sheet.getByRole('button', { name: '20 ใบ (4×5)' }).click();
      await expect(sheet.getByText(/20 แก้ว · 2 กับดัก/)).toBeVisible();

      // Rotate to landscape while sheet is STILL OPEN -> sheet must auto-close cleanly!
      await rotateTo(page, device.landscape);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await assertStableViewport(page, `${device.name} /shots landscape`);
      await assertHeaderSingleLine(page, `${device.name} /shots landscape`);

      // Inline desktop settings panel is now active & preserves the 20-glass selection
      await expect(page.getByRole('heading', { name: 'ตั้งค่าถาดแก้ว' })).toBeVisible();
      await expect(page.getByRole('button', { name: /^เปิดแก้วที่ \d+$/ })).toHaveCount(20);

      // Rotate back to portrait -> sheet stays closed and 20-glass board remains intact
      await rotateTo(page, device.portrait);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await assertStableViewport(page, `${device.name} /shots portrait-return`);
      await expect(page.getByRole('button', { name: /^เปิดแก้วที่ \d+$/ })).toHaveCount(20);
    }
  });

  test('iPad Air & iPad Pro: 3D Dice recalculates tray geometry cleanly across portrait <-> landscape with 6 dice and modal', async ({
    page,
  }) => {
    const device = IPAD_PROFILES[1]; // iPad Pro 11" (834x1194 <-> 1194x834)
    await page.setViewportSize(device.portrait);
    await page.goto('/dice', { waitUntil: 'networkidle' });

    const addBtn = page.getByRole('button', { name: 'เพิ่มจำนวนลูกเต๋า' });
    for (let i = 0; i < 5; i++) await addBtn.click();
    await expect(page.getByTestId('dice-count-value')).toHaveText('6 ลูก');

    const assertDiceStrictlyInTray = async (label: string) => {
      await assertStableViewport(page, label);
      await assertHeaderSingleLine(page, label);

      const trayBox = await page.locator('.felt-well.border-dashed').boundingBox();
      const dice = page.getByRole('button', { name: /ทอยลูกเต๋า 3 มิติ ลูกที่/ });
      await expect(dice).toHaveCount(6);
      expect(trayBox).not.toBeNull();

      for (let i = 0; i < 6; i++) {
        const dieBox = await dice.nth(i).boundingBox();
        expect(dieBox).not.toBeNull();
        expect(Math.abs(dieBox!.width - dieBox!.height)).toBeLessThanOrEqual(2);
        expect(dieBox!.x).toBeGreaterThanOrEqual(trayBox!.x - 1);
        expect(dieBox!.x + dieBox!.width).toBeLessThanOrEqual(trayBox!.x + trayBox!.width + 1);
      }
    };

    await assertDiceStrictlyInTray('iPad Pro 11" /dice portrait');
    await rotateTo(page, device.landscape);
    await assertDiceStrictlyInTray('iPad Pro 11" /dice landscape');
    await rotateTo(page, device.portrait);
    await assertDiceStrictlyInTray('iPad Pro 11" /dice portrait-2');

    // Roll 6 dice, open result modal, and rotate while dialog is open
    await page.getByRole('button', { name: /โยนลูกเต๋า 6 ลูก/ }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible({ timeout: 5000 });

    await rotateTo(page, device.landscape);
    const dialogBox = await dialog.boundingBox();
    expect(dialogBox).not.toBeNull();
    expect(dialogBox!.y).toBeGreaterThanOrEqual(0);
    expect(dialogBox!.y + dialogBox!.height).toBeLessThanOrEqual(device.landscape.height + 1);
  });

  test('iPad Air & iPad Pro: Fortune Wheel stays perfectly circular & in-bounds across portrait <-> landscape flips', async ({
    page,
  }) => {
    const device = IPAD_PROFILES[0]; // iPad Air 11" (820x1180 <-> 1180x820)
    await page.setViewportSize(device.portrait);
    await page.goto('/wheel', { waitUntil: 'networkidle' });

    const input = page.getByPlaceholder('พิมพ์ชื่อเพื่อนแล้วกด Enter');
    const addBtn = page.getByRole('button', { name: /^เพิ่ม$/ });
    for (const name of ['บีม', 'ไอซ์', 'มิ้นท์', 'ก้อง', 'เต้', 'แพรว', 'ออม']) {
      await input.fill(name);
      await addBtn.click();
    }

    const assertCircularWheelInBounds = async (label: string) => {
      await assertStableViewport(page, label);
      await assertHeaderSingleLine(page, label);

      const panelBox = await page.locator('section.felt-panel').first().boundingBox();
      const wheelBox = await page.getByRole('button', { name: 'หมุนวงล้อสุ่มชื่อ' }).boundingBox();
      expect(panelBox).not.toBeNull();
      expect(wheelBox).not.toBeNull();
      expect(
        Math.abs(wheelBox!.width - wheelBox!.height),
        `Wheel lost 1:1 square aspect ratio on ${label}: ${wheelBox!.width}x${wheelBox!.height}`,
      ).toBeLessThanOrEqual(2);
      expect(wheelBox!.x).toBeGreaterThanOrEqual(panelBox!.x - 1);
      expect(wheelBox!.x + wheelBox!.width).toBeLessThanOrEqual(panelBox!.x + panelBox!.width + 1);
    };

    await assertCircularWheelInBounds('iPad Air /wheel portrait');
    await rotateTo(page, device.landscape);
    await assertCircularWheelInBounds('iPad Air /wheel landscape');
    await rotateTo(page, device.portrait);
    await assertCircularWheelInBounds('iPad Air /wheel portrait-2');
  });

  test('iPad Air & iPad Pro: Playing Cards (/cards) & Blackout Deck (/blackout) stay unclipped and preserve modals across rotation', async ({
    page,
  }) => {
    const device = IPAD_PROFILES[0]; // iPad Air 11"

    // 1) Playing Cards (/cards)
    await page.setViewportSize(device.portrait);
    await page.goto('/cards', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /จั่วไพ่ใบแรก/ }).click();
    await expect(page.getByText('51 / 52 ใบ')).toBeVisible();
    await assertStableViewport(page, 'iPad Air /cards portrait');

    await rotateTo(page, device.landscape);
    await assertStableViewport(page, 'iPad Air /cards landscape');
    await assertHeaderSingleLine(page, 'iPad Air /cards landscape');
    await expect(page.getByText('51 / 52 ใบ')).toBeVisible();
    await expect(page.getByText('กติการอบนี้')).toBeVisible();

    // Open RulesModal in landscape and rotate back to portrait -> stays inside viewport
    await page.getByRole('button', { name: /ตั้งค่ากติกา/ }).click();
    const rulesDialog = page.getByRole('dialog');
    await expect(rulesDialog).toBeVisible();
    await rotateTo(page, device.portrait);
    const rulesBox = await rulesDialog.boundingBox();
    expect(rulesBox).not.toBeNull();
    expect(rulesBox!.y).toBeGreaterThanOrEqual(0);
    expect(rulesBox!.y + rulesBox!.height).toBeLessThanOrEqual(device.portrait.height + 1);
    await page.getByRole('button', { name: 'ปิดหน้าต่าง' }).click();

    // 2) Blackout Deck (/blackout)
    await page.goto('/blackout', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /จั่วการ์ดใบแรก/ }).click();
    await expect(page.getByText('29 / 30 ใบ')).toBeVisible();

    const assertBlackoutHealthy = async (label: string) => {
      await assertStableViewport(page, label);
      await assertHeaderSingleLine(page, label);

      // 4 intensity buttons remain aligned on one single row
      const yPositions = await page
        .locator('[aria-label="เลือกระดับความแรง"] button')
        .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().y));
      expect(Math.max(...yPositions) - Math.min(...yPositions)).toBeLessThan(4);

      // Drawn card ivory inset has zero vertical clipping
      const ivoryInset = page.locator('button[aria-label^="การ์ด "] .ivory-stock');
      await expect(ivoryInset).toBeVisible();
      const clipInfo = await ivoryInset.evaluate((el) => ({
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
      }));
      expect(clipInfo.scrollHeight).toBeLessThanOrEqual(clipInfo.clientHeight + 2);
    };

    await assertBlackoutHealthy('iPad Air /blackout portrait');
    await rotateTo(page, device.landscape);
    await assertBlackoutHealthy('iPad Air /blackout landscape');

    // Open Deck Manager Modal in landscape, rotate to portrait -> modal remains strictly within viewport
    await page.getByRole('button', { name: /จัดการสำรับ/ }).click();
    const deckModal = page.getByRole('dialog');
    await expect(deckModal).toBeVisible();
    await rotateTo(page, device.portrait);
    const deckModalBox = await deckModal.boundingBox();
    expect(deckModalBox).not.toBeNull();
    expect(deckModalBox!.y).toBeGreaterThanOrEqual(0);
    expect(deckModalBox!.y + deckModalBox!.height).toBeLessThanOrEqual(device.portrait.height + 1);
  });
});
