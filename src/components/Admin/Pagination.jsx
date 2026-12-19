import Link from "next/link";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { buildHref, PAGE_SIZES } from "@/lib/reports/filters";

// Table footer: "Page 6 of 13 · Showing 126–150 of 312", rows per page,
// a "Go to" page box, and numbered page buttons between Previous / Next
// arrows ( ‹ 1 … 4 5 [6] 7 8 … 13 › ).
// `window` ({ page, pageSize, total, totalPages, start, end }) is computed by
// the server; every control is a plain link (or a plain GET form for
// "Go to") that patches the page address, so no client JavaScript is needed.
// Report pages pass `pathname` + `filters`; any other table passes `hrefFor`,
// a function from a patch ({ page } or { pageSize, page }) to a link. `note`
// is extra text after the "Showing" line (the sort order, a search term).
// A page number past the end is clamped to the last page by the server.
const number = new Intl.NumberFormat("en-IN");

// How many numbered buttons sit around the current page (2 each side).
const SPREAD = 2;

const BOX =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-medium transition";
const PAGE_BTN = `${BOX} border-mist text-ink hover:border-brand hover:text-brand bg-white`;
const PAGE_CURRENT = `${BOX} border-brand bg-brand text-white`;
const ARROW =
  "text-ink hover:text-brand hover:bg-catskill inline-flex h-9 w-9 items-center justify-center rounded-lg transition";
const ARROW_OFF =
  "text-slate-soft inline-flex h-9 w-9 items-center justify-center rounded-lg";

/**
 * The page numbers to show: the first, the last, and SPREAD either side of
 * the current one, with "gap" where numbers are skipped.
 * page 6 of 13 -> [1, "gap", 4, 5, 6, 7, 8, "gap", 13]
 */
function pageList(page, totalPages) {
  const from = Math.max(1, page - SPREAD);
  const to = Math.min(totalPages, page + SPREAD);
  const list = [];
  if (from > 1) list.push(1);
  if (from > 2) list.push("gap-start");
  for (let p = from; p <= to; p += 1) list.push(p);
  if (to < totalPages - 1) list.push("gap-end");
  if (to < totalPages) list.push(totalPages);
  return list;
}

/**
 * "Go to" is a plain GET form. Its action and hidden fields come from the
 * link for page 1, so the filters, search, sort and rows per page are kept
 * and only `page` changes.
 */
function GoToPage({ firstPageHref, totalPages }) {
  const url = new URL(firstPageHref, "http://local");
  const kept = [...url.searchParams.entries()].filter(([k]) => k !== "page");
  return (
    <form action={url.pathname} method="get" className="flex items-center gap-2">
      {kept.map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <label htmlFor="goto-page" className="sr-only">
        Go to page
      </label>
      <input
        id="goto-page"
        name="page"
        type="number"
        inputMode="numeric"
        min={1}
        max={totalPages}
        required
        placeholder="Go to"
        className="border-mist text-ink placeholder:text-slate-soft focus:border-brand h-9 w-20 rounded-lg border bg-white px-2.5 text-sm outline-none"
      />
      <button
        type="submit"
        className="border-mist text-ink hover:border-brand hover:text-brand h-9 rounded-lg border bg-white px-3 text-xs font-semibold tracking-wide uppercase transition"
      >
        Go
      </button>
    </form>
  );
}

export default function Pagination({
  pathname,
  filters,
  window: win,
  hrefFor,
  note,
}) {
  if (!win || !win.total) return null;
  const { page, pageSize, total, totalPages, start, end } = win;
  const href = hrefFor ?? ((patch) => buildHref(pathname, filters, patch));
  const manyPages = totalPages > 1;

  return (
    <div className="border-mist text-shuttle flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm">
      <p>
        <span className="text-ink font-medium">
          Page {number.format(page)} of {number.format(totalPages)}
        </span>
        <span>
          {" "}
          · Showing {number.format(start)}–{number.format(end)} of{" "}
          {number.format(total)}
        </span>
        {note ? <span> · {note}</span> : null}
      </p>

      <div className="flex flex-wrap items-center gap-4">
        <p className="flex items-center gap-2">
          <span>Rows per page:</span>
          {PAGE_SIZES.map((size) =>
            size === pageSize ? (
              <span key={size} className="text-brand font-semibold">
                {size}
              </span>
            ) : (
              <Link
                key={size}
                href={href({ pageSize: size, page: 1 })}
                className="hover:text-brand"
              >
                {size}
              </Link>
            ),
          )}
        </p>

        {manyPages ? (
          <GoToPage firstPageHref={href({ page: 1 })} totalPages={totalPages} />
        ) : null}

        {manyPages ? (
          <nav aria-label="Pages" className="flex items-center gap-1.5">
            {page > 1 ? (
              <Link
                href={href({ page: page - 1 })}
                className={ARROW}
                aria-label="Previous page"
              >
                <FiChevronLeft aria-hidden="true" className="h-4 w-4" />
              </Link>
            ) : (
              <span className={ARROW_OFF} aria-disabled="true">
                <FiChevronLeft aria-hidden="true" className="h-4 w-4" />
              </span>
            )}

            {pageList(page, totalPages).map((p) =>
              typeof p === "string" ? (
                <span
                  key={p}
                  aria-hidden="true"
                  className="text-slate-soft px-1"
                >
                  …
                </span>
              ) : p === page ? (
                <span key={p} className={PAGE_CURRENT} aria-current="page">
                  {number.format(p)}
                </span>
              ) : (
                <Link
                  key={p}
                  href={href({ page: p })}
                  className={PAGE_BTN}
                  aria-label={`Page ${p}`}
                >
                  {number.format(p)}
                </Link>
              ),
            )}

            {page < totalPages ? (
              <Link
                href={href({ page: page + 1 })}
                className={ARROW}
                aria-label="Next page"
              >
                <FiChevronRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            ) : (
              <span className={ARROW_OFF} aria-disabled="true">
                <FiChevronRight aria-hidden="true" className="h-4 w-4" />
              </span>
            )}
          </nav>
        ) : null}
      </div>
    </div>
  );
}
