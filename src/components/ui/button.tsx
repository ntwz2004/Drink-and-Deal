import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold ring-offset-background transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "border border-[#F2CE7E]/45 bg-gradient-to-b from-[#E5B454] to-[#C8932E] text-primary-foreground shadow-brass-press hover:from-[#ECC068] hover:to-[#D59E36] active:translate-y-[2px] active:shadow-brass-pressed",
        lacquer:
          "border border-[#F08A8A]/35 bg-gradient-to-b from-[#BF2B2B] to-[#981C1C] text-ivory shadow-lacquer-press hover:from-[#CA3131] hover:to-[#A42020] active:translate-y-[2px] active:shadow-lacquer-pressed",
        destructive:
          "border border-[#F08A8A]/35 bg-gradient-to-b from-[#BF2B2B] to-[#981C1C] text-destructive-foreground shadow-lacquer-press hover:from-[#CA3131] hover:to-[#A42020] active:translate-y-[2px] active:shadow-lacquer-pressed",
        outline:
          "border border-primary/30 bg-felt-elevated text-foreground shadow-felt-press hover:border-primary/55 hover:bg-felt-hover active:translate-y-[2px] active:shadow-none",
        secondary:
          "border border-primary/20 bg-secondary text-secondary-foreground shadow-felt-press hover:bg-felt-rail active:translate-y-[2px] active:shadow-none",
        ghost: "text-foreground/85 hover:bg-primary/10 hover:text-foreground active:translate-y-[1px]",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-4 py-2",
        sm: "h-10 rounded-lg px-3.5 text-xs",
        lg: "h-12 rounded-xl px-7 text-base",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
