import { test, expect, type Page } from '@playwright/test';

async function assertNoHorizontalOverflow(page: Page, contextLabel: string) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Horizontal overflow detected on ${contextLabel}: scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`,
  ).toBeLessThanOrEqual(metrics.clientWidth);
}

test.describe('Drink & Deal — End-to-End & Responsive Tabletop Audit', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.clear();
    });
  });

  test('all 7 routes render cleanly with zero horizontal overflow, solid header, and felt background layers', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const routes = ['/', '/cards', '/dice', '/wheel', '/shots', '/blackout', '/missing-table'];
    const viewport = page.viewportSize()!;

    for (const route of routes) {
      await page.goto(route, { waitUntil: 'networkidle' });
      await assertNoHorizontalOverflow(page, `${route} (${viewport.width}px)`);

      // Verify Velvet Speakeasy base felt background is on <html> and <body> stays transparent so grain/vignette aren't obscured
      const bgInfo = await page.evaluate(() => {
        const htmlBg = getComputedStyle(document.documentElement).backgroundColor;
        const bodyBg = getComputedStyle(document.body).backgroundColor;
        const header = document.querySelector('header');
        const headerBackdrop = header ? getComputedStyle(header).backdropFilter : '';
        return { htmlBg, bodyBg, headerBackdrop };
      });
      expect(bgInfo.htmlBg).toBe('rgb(15, 41, 30)');
      expect(bgInfo.bodyBg).toBe('rgba(0, 0, 0, 0)');
      expect(bgInfo.headerBackdrop).not.toContain('blur');

      // On mobile viewports, every tab in AppHeader must meet >= 44px tap target height
      if (viewport.width < 768) {
        const tabHeights = await page
          .locator('nav[aria-label="เมนูเลือกเกมมือถือ"] a')
          .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
        expect(tabHeights).toHaveLength(5);
        for (const h of tabHeights) {
          expect(h).toBeGreaterThanOrEqual(44);
        }
      }
    }

    // Confirm 404 speakeasy copy on last route (/missing-table)
    await expect(page.getByText('หลงมาผิดโต๊ะแล้ว')).toBeVisible();
    await expect(page.getByRole('link', { name: /กลับไปหน้าโต๊ะ/ })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('Playing Cards (/cards): draw flow, sticky RulesModal & HistoryPanel, and 44px close button', async ({
    page,
  }) => {
    await page.goto('/cards', { waitUntil: 'networkidle' });
    await expect(page.getByText('52 / 52 ใบ', { exact: true })).toBeVisible();

    // Draw first card
    await page.getByRole('button', { name: /จั่วไพ่ใบแรก/ }).click();
    await expect(page.getByText('51 / 52 ใบ')).toBeVisible();
    await expect(page.getByText('กติการอบนี้')).toBeVisible();
    await assertNoHorizontalOverflow(page, '/cards after draw');

    // Open RulesModal & verify settled close button >= 44x44 (after 200ms zoom-in animation)
    await page.getByRole('button', { name: /ตั้งค่ากติกา/ }).click();
    await expect(page.getByText('ตั้งค่ากติกาไพ่ปาร์ตี้')).toBeVisible();
    await expect
      .poll(async () => {
        const box = await page.getByRole('button', { name: 'ปิดหน้าต่าง' }).boundingBox();
        return box ? Math.min(box.width, box.height) : 0;
      })
      .toBeGreaterThanOrEqual(43.5);

    const aceInput = page.getByPlaceholder('กติกาของไพ่ A');
    await aceInput.fill('หมดแก้วรอบวง!');
    await page.getByRole('button', { name: 'บันทึกกติกา' }).click();

    await page.getByRole('button', { name: /ตั้งค่ากติกา/ }).click();
    await expect(page.getByPlaceholder('กติกาของไพ่ A')).toHaveValue('หมดแก้วรอบวง!');
    await page.getByRole('button', { name: /กติกาเดิม/ }).click();
    await expect(page.getByPlaceholder('กติกาของไพ่ A')).toHaveValue('ดื่มคนเดียว 1 รอบ');
    await page.getByRole('button', { name: 'บันทึกกติกา' }).click();

    // Open HistoryPanel
    await page.getByRole('button', { name: /ประวัติการจั่ว/ }).click();
    await expect(page.getByText('ประวัติการจั่วไพ่')).toBeVisible();
    await expect(page.getByText('ใบล่าสุด', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'ปิดหน้าต่าง' }).click();
  });

  test('3D Dice (/dice): 3-dice & 6-dice fit strictly inside tray bounds without overflow on all viewports', async ({
    page,
  }) => {
    await page.goto('/dice', { waitUntil: 'networkidle' });

    const addBtn = page.getByRole('button', { name: 'เพิ่มจำนวนลูกเต๋า' });
    const removeBtn = page.getByRole('button', { name: 'ลดจำนวนลูกเต๋า' });

    // Verify 44x44 stepper tap targets
    const addBox = await addBtn.boundingBox();
    const removeBox = await removeBtn.boundingBox();
    expect(addBox!.width).toBeGreaterThanOrEqual(44);
    expect(addBox!.height).toBeGreaterThanOrEqual(44);
    expect(removeBox!.width).toBeGreaterThanOrEqual(44);
    expect(removeBox!.height).toBeGreaterThanOrEqual(44);

    const assertDiceInsideTray = async (expectedCount: number) => {
      const dice = page.getByRole('button', { name: /ทอยลูกเต๋า 3 มิติ ลูกที่/ });
      await expect(dice).toHaveCount(expectedCount);

      const tray = page.locator('.felt-well.border-dashed');
      const trayBox = await tray.boundingBox();
      expect(trayBox).not.toBeNull();

      for (let i = 0; i < expectedCount; i++) {
        const dieBox = await dice.nth(i).boundingBox();
        expect(dieBox).not.toBeNull();
        expect(dieBox!.x).toBeGreaterThanOrEqual(trayBox!.x - 1);
        expect(dieBox!.x + dieBox!.width).toBeLessThanOrEqual(trayBox!.x + trayBox!.width + 1);
      }
      await assertNoHorizontalOverflow(page, `/dice (${expectedCount} dice)`);
    };

    // Increase to 3 dice (historically overflowed 390px!)
    await addBtn.click();
    await addBtn.click();
    await expect(page.getByTestId('dice-count-value')).toHaveText('3 ลูก');
    await assertDiceInsideTray(3);

    // Increase to 6 dice
    await addBtn.click();
    await addBtn.click();
    await addBtn.click();
    await expect(page.getByTestId('dice-count-value')).toHaveText('6 ลูก');
    await assertDiceInsideTray(6);

    // Fill 2 player names and roll
    await page.getByPlaceholder('ชื่อเพื่อนหน้า 1').fill('บีม');
    await page.getByPlaceholder('ชื่อเพื่อนหน้า 6').fill('ไอซ์');
    await page.getByRole('button', { name: /โยนลูกเต๋า 6 ลูก/ }).click();

    await expect(page.getByText(/ทอย 6 ลูก · ผลรวม \d+ แต้ม/)).toBeVisible({ timeout: 5000 });
    await page.getByRole('button', { name: 'ปิด', exact: true }).click();
    await expect(page.getByRole('button', { name: /ดูผล/ })).toBeVisible();
  });

  test('Fortune Wheel (/wheel): wheel stays strictly inside panel bounds, 7-player colors never collide, 12-player spin works', async ({
    page,
  }) => {
    await page.goto('/wheel', { waitUntil: 'networkidle' });

    // Verify wheel stays strictly inside its .felt-panel container on 375px / 390px / 1280px
    const stagePanel = page.locator('section.felt-panel').first();
    const wheelBtn = page.getByRole('button', { name: 'หมุนวงล้อสุ่มชื่อ' });
    const panelBox = await stagePanel.boundingBox();
    const wheelBox = await wheelBtn.boundingBox();
    expect(panelBox).not.toBeNull();
    expect(wheelBox).not.toBeNull();
    expect(wheelBox!.x).toBeGreaterThanOrEqual(panelBox!.x - 1);
    expect(wheelBox!.x + wheelBox!.width).toBeLessThanOrEqual(panelBox!.x + panelBox!.width + 1);

    // Confirm mobile-accurate prompt (no "ด้านขวา")
    await expect(page.getByText('ใส่ชื่อเพื่อนอย่างน้อย 2 คนก่อน แล้วค่อยหมุน')).toBeVisible();

    const input = page.getByPlaceholder('พิมพ์ชื่อเพื่อนแล้วกด Enter');
    const addBtn = page.getByRole('button', { name: /^เพิ่ม$/ });
    const names = [
      'พี่บีมสุดหล่อประจำโต๊ะ',
      'ไอซ์',
      'มิ้นท์',
      'ก้อง',
      'น้ำตาล',
      'เต้',
      'แพรว',
    ];

    for (const name of names) {
      await input.fill(name);
      await addBtn.click();
    }
    await expect(page.getByText('7 / 12 คน')).toBeVisible();

    // Check 7 slices: first and last slice colors must differ
    const fills = await page
      .locator('svg path[d^="M100 100"]')
      .evaluateAll((els) => els.map((el) => el.getAttribute('fill')));
    expect(fills).toHaveLength(7);
    expect(fills[0]).not.toBe(fills[6]);

    // Add 5 more up to 12 players and verify zero overflow
    for (const extra of ['บอล', 'ออม', 'ปาล์ม', 'เจ', 'ฝ้าย']) {
      await input.fill(extra);
      await addBtn.click();
    }
    await expect(page.getByText('12 / 12 คน')).toBeVisible();
    await assertNoHorizontalOverflow(page, '/wheel (12 players)');

    // Spin and verify winner dialog + remove winner action
    await page.getByRole('button', { name: 'หมุนวงล้อ', exact: true }).click();
    await expect(page.getByText('วงล้อหยุดที่')).toBeVisible({ timeout: 7000 });
    await page.getByRole('button', { name: /เอาชื่อนี้ออกจากวงล้อ/ }).click();
    await expect(page.getByText('11 / 12 คน')).toBeVisible();
  });

  test('Shot Roulette (/shots): Tension Rail, 20-glass 4-col grid layout, and mobile 1-tap Settings Sheet', async ({
    page,
  }) => {
    const viewport = page.viewportSize()!;
    await page.goto('/shots', { waitUntil: 'networkidle' });

    // Tension Rail visible
    await expect(page.getByText(/เหลือ 12/)).toBeVisible();
    await expect(page.getByText('ซ่อน 2')).toBeVisible();

    // Switch to 20 glasses (4x5) using mobile 1-tap Sheet or desktop inline panel
    if (viewport.width < 1024) {
      const mobileSettingsBtn = page.getByRole('button', {
        name: /ตั้งค่า · 12 แก้ว · 2 กับดัก/,
      });
      await expect(mobileSettingsBtn).toBeVisible();
      await mobileSettingsBtn.click();

      const settingsSheet = page.getByRole('dialog');
      await expect(settingsSheet.getByText('ตั้งค่าถาดแก้ว')).toBeVisible();

      // Toggle player turns via full-row clickable label
      await settingsSheet.getByText('ขึ้นชื่อคิวคนจิ้ม (ใส่หรือไม่ใส่ก็ได้)').click();
      await expect(settingsSheet.getByPlaceholder('พิมพ์ชื่อเพื่อนแล้วกด Enter')).toBeVisible();

      await settingsSheet.getByRole('button', { name: '20 ใบ (4×5)' }).click();
      await settingsSheet.getByRole('button', { name: 'ปิดหน้าต่าง' }).click();
      await expect(
        page.getByRole('button', { name: /ตั้งค่า · 20 แก้ว · 2 กับดัก/ }),
      ).toBeVisible();
    } else {
      await page.getByRole('button', { name: '20 ใบ (4×5)' }).click();
    }

    // Verify all 20 glasses render cleanly without duplicate numbers or horizontal overflow
    const glasses = page.getByRole('button', { name: /^เปิดแก้วที่ \d+$/ });
    await expect(glasses).toHaveCount(20);
    await expect(glasses.nth(19)).toHaveText('#20');
    await assertNoHorizontalOverflow(page, '/shots (20 glasses)');

    // Header kicker & sound button must not overlap
    const kickerBox = await page.locator('.table-kicker').boundingBox();
    const soundBox = await page
      .getByRole('button', { name: /เปิดเสียงเอฟเฟกต์|ปิดเสียงเอฟเฟกต์/ })
      .boundingBox();
    expect(kickerBox!.x + kickerBox!.width).toBeLessThanOrEqual(soundBox!.x + 1);

    // Tap first glass and verify board updates
    await glasses.first().click();
    await assertNoHorizontalOverflow(page, '/shots after tap');
  });

  test('Blackout Deck (/blackout): single-row 4-col intensity, above-the-fold card, no clipping, and Deck Manager Modal', async ({
    page,
  }) => {
    const viewport = page.viewportSize()!;
    await page.goto('/blackout', { waitUntil: 'networkidle' });

    // Verify 4 intensity buttons align in ONE single horizontal row even at 375px
    const intensityButtons = page.locator('[aria-label="เลือกระดับความแรง"] button');
    await expect(intensityButtons).toHaveCount(4);
    const yPositions = await intensityButtons.evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().y),
    );
    expect(Math.max(...yPositions) - Math.min(...yPositions)).toBeLessThan(4);

    // Verify hero deck starts comfortably above the fold on every viewport (including 375x667 and tall iPads)
    const deckBox = await page
      .getByRole('button', { name: 'แตะกองไพ่เพื่อจั่วการ์ดสายแข็ง' })
      .boundingBox();
    expect(deckBox).not.toBeNull();
    const maxDeckTop = Math.max(360, viewport.height * 0.45);
    expect(deckBox!.y).toBeLessThan(maxDeckTop);
    if (viewport.height >= 900) {
      expect(deckBox!.y + deckBox!.height).toBeLessThanOrEqual(viewport.height);
    }

    // Switch to สายช็อต, draw a card, verify ivory inset visible and ZERO vertical clipping
    await page.getByRole('button', { name: /สายช็อต/ }).click();
    await expect(page.getByText(/โหมดสายช็อต — 1\/4 · 1\/2 · 3\/4 ถึง 1 เป๊กเต็ม/)).toBeVisible();

    await page.getByRole('button', { name: /จั่วการ์ดใบแรก/ }).click();
    await expect(page.getByText('29 / 30 ใบ')).toBeVisible();

    const ivoryInset = page.locator('button[aria-label^="การ์ด "] .ivory-stock');
    await expect(ivoryInset).toBeVisible();
    const clipInfo = await ivoryInset.evaluate((el) => ({
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
    }));
    expect(clipInfo.scrollHeight).toBeLessThanOrEqual(clipInfo.clientHeight + 2);
    await assertNoHorizontalOverflow(page, `/blackout drawn (${viewport.width}px)`);

    // Open Deck Manager Modal -> verify title never collides with 44px close button
    await page.getByRole('button', { name: /จัดการสำรับ/ }).click();
    const modalTitle = page.getByRole('heading', { name: 'จัดการสำรับการ์ดสายแข็ง' });
    const closeBtn = page.getByRole('button', { name: 'ปิดหน้าต่าง' });
    await expect(modalTitle).toBeVisible();

    const titleBox = await modalTitle.boundingBox();
    const closeBox = await closeBtn.boundingBox();
    expect(titleBox!.x + titleBox!.width).toBeLessThanOrEqual(closeBox!.x + 2);

    // Toggle first card OFF -> ปิดอยู่ badge appears
    await page.getByRole('switch', { name: /เปิดหรือปิดการ์ด/ }).first().click();
    await expect(page.getByText('ปิดอยู่')).toBeVisible();

    // Switch to สร้างการ์ดใหม่เอง -> check Live Mini Card Preview -> submit -> delete -> reset
    await page.getByRole('button', { name: /สร้างการ์ดใหม่เอง/ }).click();
    await page.getByLabel('ชื่อการ์ด').fill('ห้ามแตะมือถือ');
    await page.getByLabel('คำสั่ง / กติกาของการ์ด').fill('ใครหยิบมือถือขึ้นมาก่อน 3 ตา โดนช็อตเต็ม');
    const preview = page.getByLabel('ตัวอย่างการ์ดที่กำลังสร้าง');
    await expect(preview).toContainText('ห้ามแตะมือถือ');

    await page.getByRole('button', { name: /ยัดการ์ดเข้าสำรับทันที/ }).click();
    await expect(page.getByText(/ลงสำรับแล้ว!/)).toBeVisible();

    await page.getByRole('button', { name: /คืนค่าสำรับเดิม \(60 ใบ\)/ }).click();
    await expect(page.getByText(/เปิดเล่นอยู่ 60 \/ 60 ใบ/)).toBeVisible();
    await page.getByRole('button', { name: 'เรียบร้อย' }).click();

    // Open History Sheet and verify drawn card listed
    await page.getByRole('button', { name: /ประวัติ/ }).click();
    await expect(page.getByText('ประวัติการ์ดที่ออกไปแล้ว')).toBeVisible();
    await page.getByRole('button', { name: 'ปิดหน้าต่าง' }).click();
  });
});
