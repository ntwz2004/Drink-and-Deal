import { useState, useEffect, useRef } from 'react';

interface Props {
  face: number;
  isRolling: boolean;
  onClick: () => void;
  size?: number;
  rollCount?: number;
  label?: string;
}

const DOT_POSITIONS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 28], [72, 28], [28, 50], [72, 50], [28, 72], [72, 72]],
};

// Final X,Y degrees to show each face
const FACE_ANGLES: Record<number, [number, number]> = {
  1: [0, 0],
  2: [0, 90],
  3: [-90, 0],
  4: [90, 0],
  5: [0, -90],
  6: [0, 180],
};

const DiceFace = ({
  dots,
  transform,
  radius,
  isOne = false,
}: {
  dots: [number, number][];
  transform: string;
  radius: number;
  isOne?: boolean;
}) => (
  <div
    className="absolute h-full w-full"
    style={
      {
        transform,
        borderRadius: `${radius}px`,
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
        background: 'linear-gradient(145deg, #FBF7EC 0%, #EFE5CE 62%, #DDD0B2 100%)',
        border: '1.5px solid #CBBDA0',
        boxShadow:
          'inset 0 2px 5px rgba(255,253,245,0.9), inset 0 -3px 6px rgba(45,35,20,0.22)',
      } as React.CSSProperties
    }
  >
    {dots.map(([x, y], i) => (
      <div
        key={i}
        className={`absolute rounded-full ${isOne ? 'h-[23%] w-[23%]' : 'h-[16%] w-[16%]'}`}
        style={{
          left: `${x}%`,
          top: `${y}%`,
          transform: 'translate(-50%, -50%)',
          background: isOne
            ? 'radial-gradient(circle at 38% 38%, #DF4141 0%, #A91E1E 78%, #7E1313 100%)'
            : 'radial-gradient(circle at 38% 38%, #3B322A 0%, #1B1612 80%, #0E0B08 100%)',
          boxShadow: 'inset 0 2px 3px rgba(0,0,0,0.45), 0 1px 0 rgba(255,253,246,0.75)',
        }}
      />
    ))}
  </div>
);

const Dice3D = ({
  face,
  isRolling,
  onClick,
  size = 180,
  rollCount = 0,
  label = 'ทอยลูกเต๋า 3 มิติ',
}: Props) => {
  const half = size / 2;
  const radius = Math.max(10, Math.round(size * 0.12));

  const [rotation, setRotation] = useState(() => {
    const [x, y] = FACE_ANGLES[face] ?? [0, 0];
    return { x, y };
  });
  const prevRolling = useRef(false);
  const prevFace = useRef(face);
  const spinParity = useRef(1);

  useEffect(() => {
    if (isRolling && !prevRolling.current) {
      const [targetX, targetY] = FACE_ANGLES[face] ?? [0, 0];
      // Alternate spin direction so consecutive rolls always tumble visibly even on identical faces
      spinParity.current *= -1;
      const spinsX = (Math.floor(Math.random() * 2) + 3) * 360 * spinParity.current;
      const spinsY = (Math.floor(Math.random() * 2) + 3) * 360 * (Math.random() > 0.5 ? 1 : -1);
      setRotation((prev) => {
        const baseX = Math.round(prev.x / 360) * 360;
        const baseY = Math.round(prev.y / 360) * 360;
        return {
          x: baseX + targetX + spinsX,
          y: baseY + targetY + spinsY,
        };
      });
    } else if (!isRolling && !prevRolling.current && face !== prevFace.current) {
      const [x, y] = FACE_ANGLES[face] ?? [0, 0];
      setRotation({ x, y });
    }
    prevRolling.current = isRolling;
    prevFace.current = face;
  }, [isRolling, face, rollCount]);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isRolling}
      aria-label={label}
      className="relative shrink-0 cursor-pointer border-none bg-transparent p-0 outline-none transition-transform duration-150 hover:scale-[1.03] active:scale-[0.97] disabled:cursor-default focus-visible:ring-2 focus-visible:ring-primary"
      style={{
        width: size,
        height: size,
        borderRadius: `${radius}px`,
      }}
    >
      {/* Grounded contact shadow on felt tray */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-2.5 left-1/2 h-3 w-[82%] -translate-x-1/2 rounded-full bg-black/60 blur-[6px] transition-all duration-300 ${
          isRolling ? 'scale-75 opacity-40' : 'scale-100 opacity-75'
        }`}
      />
      <div
        className="pointer-events-none relative h-full w-full"
        style={
          {
            perspective: `${size * 5}px`,
            WebkitPerspective: `${size * 5}px`,
          } as React.CSSProperties
        }
      >
        <div
          className="pointer-events-none relative h-full w-full motion-reduce:!transition-none"
          style={
            {
              transformStyle: 'preserve-3d',
              WebkitTransformStyle: 'preserve-3d',
              transition: isRolling ? 'transform 1.6s cubic-bezier(0.15, 0.8, 0.3, 1)' : 'none',
              transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
              willChange: isRolling ? 'transform' : 'auto',
            } as React.CSSProperties
          }
        >
          <DiceFace dots={DOT_POSITIONS[1]} transform={`translateZ(${half}px)`} radius={radius} isOne />
          <DiceFace dots={DOT_POSITIONS[6]} transform={`rotateY(180deg) translateZ(${half}px)`} radius={radius} />
          <DiceFace dots={DOT_POSITIONS[5]} transform={`rotateY(90deg) translateZ(${half}px)`} radius={radius} />
          <DiceFace dots={DOT_POSITIONS[2]} transform={`rotateY(-90deg) translateZ(${half}px)`} radius={radius} />
          <DiceFace dots={DOT_POSITIONS[3]} transform={`rotateX(90deg) translateZ(${half}px)`} radius={radius} />
          <DiceFace dots={DOT_POSITIONS[4]} transform={`rotateX(-90deg) translateZ(${half}px)`} radius={radius} />
        </div>
      </div>
    </button>
  );
};

export default Dice3D;
