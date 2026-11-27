/** A glass card in a list, as the home screen's tokens. */
export const LIST_CARD =
	"glass bg-jetty-ink/50 hover:bg-jetty-paper/5 flex w-full items-center gap-3 rounded-2xl py-3 pr-4 pl-3 text-left transition-colors";

/** The round letter or icon that starts a list card. */
export const LIST_GLYPH =
	"bg-secondary flex size-10 shrink-0 items-center justify-center rounded-full text-lg font-medium";

/** A list card's title, subtitle and amount. */
export const LIST_TITLE = "truncate text-base leading-[22px] font-medium";
export const LIST_SUBTITLE = "truncate text-[13px] leading-[18px] opacity-40";
export const LIST_AMOUNT = "shrink-0 text-right text-lg leading-6 font-medium whitespace-nowrap";

/** The small heading above a list, as "Tokens" on the home screen. */
export const SECTION_LABEL = "px-4 py-0.5 text-[13px] uppercase opacity-50";

/** The onboarding's two-way switch: a dark track whose chosen side is a raised pill. */
export const SEGMENTED_LIST =
	"border-jetty-line bg-jetty-ink w-full gap-1 border p-1 group-data-horizontal/tabs:h-[50px]";
export const SEGMENTED_TAB =
	"text-jetty-paper/50 hover:text-jetty-paper data-active:text-jetty-paper data-active:bg-card h-full text-base data-active:shadow-none";
