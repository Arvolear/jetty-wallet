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

/** The underlined text switch, as Esplora / Waterfalls. */
export const TEXT_TABS_LIST = "gap-3 p-0 group-data-horizontal/tabs:h-auto";
export const TEXT_TAB =
	"text-jetty-paper/50 hover:text-jetty-paper data-active:text-jetty-paper dark:text-jetty-paper/50 dark:hover:text-jetty-paper dark:data-active:text-jetty-paper h-auto flex-none border-0 p-0 text-sm font-normal underline-offset-4 after:hidden data-active:underline";

/** A form split into sections by thin rules. */
export const FORM_SECTIONS =
	"flex flex-col gap-6 [&>*+*]:border-t [&>*+*]:border-jetty-line [&>*+*]:pt-6";
export const FORM_SECTION = "flex flex-col gap-4";
export const FORM_HEADING = "flex items-center justify-between gap-3 px-6 text-sm";
export const FORM_NOTE = "text-muted-foreground px-6 text-sm";

/** The orange "+ Add" beside a heading. */
export const ADD_ACTION =
	"text-jetty-orange flex items-center gap-1.5 text-[13px] font-medium transition-[filter] hover:brightness-125";

/** A floating menu or picker: dark frosted glass with roomy rows. */
export const MENU_POPUP =
	"glass bg-jetty-ink/80 text-jetty-paper rounded-2xl p-1.5 shadow-[0_12px_40px_rgb(0_0_0/0.6)] [backdrop-filter:blur(16px)_saturate(140%)]";
export const MENU_ITEM =
	"focus:bg-jetty-paper/8 data-highlighted:bg-jetty-paper/8 relative flex cursor-default items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";
export const MENU_CHECK =
	"text-jetty-paper pointer-events-none absolute right-3 flex items-center justify-center";

/** A plain outlined field, as on the Send form. */
export const FIELD_PILL =
	"border-jetty-paper/10 focus-within:border-jetty-paper/30 flex min-h-12 w-full items-center rounded-3xl border text-base transition-colors";

/** A field's heading row: the label left, extras such as a balance right. */
export const FIELD_LABEL_ROW = "flex items-center justify-between gap-2 px-4 py-0.5 text-[13px]";
