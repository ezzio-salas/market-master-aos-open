import { ButtonLink } from "@/components/ui/button";
import { SAMPLE } from "@/modules/sample/data";

export function DeskHero() {
  const online = String(SAMPLE.connections.length).padStart(2, "0");
  return (
    <div className="desk:pt-6 flex items-start justify-between pt-[19px] md:pt-[22px]">
      <div>
        <h1 className="type-display desk:text-[72px] text-[46px] md:text-[56px]">
          Own your <br className="md:hidden" />
          signal.
        </h1>
        <p className="type-body text-muted desk:mt-[18px] mt-3 ml-0.5 hidden md:block">
          Everything you make. Everywhere it goes.
        </p>
      </div>
      <div className="type-overline desk:hidden flex flex-col items-end gap-2 pt-2.5 whitespace-nowrap">
        <p className="text-muted">{SAMPLE.today.short}</p>
        <p className="text-ready md:hidden">{online} online</p>
      </div>
      <div className="desk:block mt-[27px] hidden">
        <ButtonLink href="/make" className="w-[276px]">
          <span aria-hidden>+</span> Make something
        </ButtonLink>
      </div>
    </div>
  );
}
