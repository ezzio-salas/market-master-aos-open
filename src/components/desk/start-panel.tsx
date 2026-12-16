import { Arrow } from "@/components/ui/arrow";
import { AppLink } from "@/components/shell/app-link";
import { ButtonLink } from "@/components/ui/button";

/** The orange "start something" panel. On mobile it is one large tile. */
export function StartPanel() {
  return (
    <>
      <AppLink
        href="/make"
        className="bg-signal relative block h-[109px] px-4 pt-[13px] md:hidden"
      >
        <span className="type-section block">
          <span aria-hidden>+ </span>Make something
        </span>
        <span className="type-body-compact mt-[9px] block">
          Image, video, carousel, or post.
          <br />
          From a brief to every feed.
        </span>
        <span aria-hidden className="type-section absolute right-6 bottom-4">
          <Arrow bold />
        </span>
      </AppLink>

      <section
        aria-labelledby="start-heading"
        className="bg-signal desk:min-h-[444px] desk:p-6 desk:pt-[22px] hidden min-h-[264px] flex-col p-5 pt-[18px] md:flex"
      >
        <p className="desk:type-label type-overline uppercase">
          01 / Start something
        </p>
        <h2
          id="start-heading"
          className="type-display desk:mt-[37px] desk:text-[53px] mt-[23px] text-[39px]"
        >
          Less admin.
          <br />
          More making.
        </h2>
        <p className="desk:type-body type-body-compact desk:mt-[34px] mt-[18px]">
          One idea <Arrow /> image, video, carousel, or post.
          <span className="desk:inline hidden">
            <br />
            Your engines. Your voice. Your final say.
          </span>
        </p>
        <ButtonLink
          href="/make"
          variant="secondary"
          className="desk:mt-[38px] mt-[23px] w-full"
        >
          <span className="desk:hidden">
            <span aria-hidden>+ </span> Make something
          </span>
          <span className="desk:inline hidden">
            What are we making today? <Arrow />
          </span>
        </ButtonLink>
        <p className="border-ink type-overline desk:block mt-[29px] hidden border-t pt-[17px]">
          GPT: ideas + images
          <br />
          Gemini + Flow: video
        </p>
      </section>
    </>
  );
}
