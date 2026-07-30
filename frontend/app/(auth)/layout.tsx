import { ModeToggle } from "@/components/mode-toggle";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-full flex-1 flex-col items-center justify-center overflow-hidden bg-background p-4">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_oklch(0.94_0.03_195)_0%,_transparent_50%),linear-gradient(to_bottom,_transparent,_oklch(0.97_0.015_200))] dark:bg-[radial-gradient(ellipse_at_top,_oklch(0.28_0.04_210)_0%,_transparent_50%),linear-gradient(to_bottom,_transparent,_oklch(0.16_0.015_230))]"
      />
      <div className="absolute top-4 right-4 z-10">
        <ModeToggle />
      </div>
      <div className="relative w-full max-w-sm">{children}</div>
    </div>
  );
}
