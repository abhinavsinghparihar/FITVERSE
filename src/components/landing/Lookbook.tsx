import { existsSync } from "node:fs";
import path from "node:path";
import { LOOKBOOK } from "@/data/photos";
import { PhotoFrame } from "@/components/ui/PhotoFrame";
import { Reveal } from "@/components/ui/Reveal";

function photoExists(src: string): boolean {
  try {
    return existsSync(path.join(process.cwd(), "public", src));
  } catch {
    return false;
  }
}

export function Lookbook() {
  return (
    <section id="lookbook" className="scroll-mt-24 border-b border-border py-20 sm:py-24 lg:py-32">
      <div className="section-shell">
        <div className="max-w-2xl">
          <p className="eyebrow">Fit in the real world</p>
          <h2 className="display mt-4 text-balance text-[clamp(2.3rem,4.6vw,4.2rem)]">
            Same size label.
            <br />
            <span className="font-editorial font-normal text-accent">Very different fit.</span>
          </h2>
        </div>

        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {LOOKBOOK.map((photo, index) => (
            <li key={photo.id}>
              <Reveal delay={index * 0.08}>
                <figure className="group">
                  <PhotoFrame photo={photo} hasPhoto={photoExists(photo.src)} />
                  <figcaption className="mt-4">
                    <p className="text-lg font-black tracking-[-0.03em] text-foreground">{photo.title}</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted">{photo.caption}</p>
                  </figcaption>
                </figure>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
