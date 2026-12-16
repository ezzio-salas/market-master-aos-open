import { Arrow } from "@/components/ui/arrow";
import { AppLink } from "@/components/shell/app-link";
import { SAMPLE } from "@/modules/sample/data";

/** Connected accounts. A list on desktop, a four-column grid on tablet. */
export function Patchbay() {
  const { connections } = SAMPLE;
  const online = String(connections.length).padStart(2, "0");

  return (
    <section aria-labelledby="patchbay-heading" className="hidden md:block">
      <div className="desk:border-ink desk:border-b desk:pb-[17px] flex items-baseline justify-between">
        <h2
          id="patchbay-heading"
          className="type-section-compact desk:type-section"
        >
          The patchbay
        </h2>
        <p className="type-overline text-ready desk:mr-[35px]">
          {online} / online
        </p>
      </div>

      <ul className="desk:block desk:mt-0 mt-[25px] grid grid-cols-4 gap-y-[9px]">
        {connections.map((item, index) => (
          <li
            key={item.name}
            className="desk:border-rule desk:flex desk:h-[42px] desk:items-center desk:border-b"
          >
            <span className="type-overline text-muted desk:block hidden w-[35px]">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="type-body-compact block flex-1">{item.name}</span>
            <span
              className={`type-overline desk:type-caption desk:mt-0 desk:w-16 mt-[3px] block normal-case ${
                item.healthy ? "text-ready" : "text-muted"
              }`}
            >
              {item.value}
            </span>
          </li>
        ))}
      </ul>

      <AppLink
        href="/accounts"
        className="type-caption mt-[19px] inline-flex h-11 items-center whitespace-pre"
      >
        Manage connections{"  "}
        <Arrow />
      </AppLink>
    </section>
  );
}
