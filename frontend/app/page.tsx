import { HomeNav } from "@/components/home-nav";
import { ModeToggle } from "@/components/mode-toggle";

export default function Home() {
  return (
    <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-background px-4 py-16 font-sans">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_oklch(0.94_0.03_195)_0%,_transparent_55%),linear-gradient(to_bottom,_transparent,_oklch(0.97_0.015_200))] dark:bg-[radial-gradient(ellipse_at_top,_oklch(0.28_0.04_210)_0%,_transparent_55%),linear-gradient(to_bottom,_transparent,_oklch(0.16_0.015_230))]"
      />
      <div className="absolute top-4 right-4 z-10">
        <ModeToggle />
      </div>
      <main className="relative flex w-full max-w-lg flex-col gap-8 text-center sm:text-left">
        <div className="flex flex-col gap-4">
          <p className="text-sm font-medium tracking-wide text-primary uppercase">
            Bienvenida
          </p>
          <h1 className="font-heading text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            Issue Tracker
          </h1>
          <p className="max-w-md text-base leading-relaxed text-muted-foreground">
            Iniciá sesión para gestionar tus proyectos e issues en un solo lugar.
          </p>
        </div>
        <div className="flex flex-col items-center sm:items-start">
          <HomeNav />
        </div>
      </main>
    </div>
  );
}
