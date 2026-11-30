#!/usr/bin/env node

import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const sourceRoot = join(root, 'src');
const componentPath = join(sourceRoot, 'components/Commons/Tables/CustomDataTable/CustomDataTable.tsx');
const component = await readFile(componentPath, 'utf8');
const tableEmptyState = await readFile(join(sourceRoot, 'components/Commons/Tables/TableEmptyState.tsx'), 'utf8');
const pagination = await readFile(
  join(sourceRoot, 'components/Commons/Tables/CustomDataTable/CustomDataTablePagination.tsx'),
  'utf8'
);
const styles = await readFile(join(sourceRoot, 'assets/styles/custom.scss'), 'utf8');
const counterStyles = await readFile(join(sourceRoot, 'components/Commons/Tables/Counter/Counter.scss'), 'utf8');
const counter = await readFile(join(sourceRoot, 'components/Commons/Tables/Counter/Counter.tsx'), 'utf8');
const moveTable = await readFile(join(sourceRoot, 'components/Commons/Tables/Move/MoveTable.tsx'), 'utf8');
const moveTableStyles = await readFile(join(sourceRoot, 'components/Commons/Tables/Move/MoveTable.scss'), 'utf8');
const pokemonStyles = await readFile(join(sourceRoot, 'pages/Pokemon/Pokemon.scss'), 'utf8');
const calculatePoint = await readFile(join(sourceRoot, 'pages/Tools/CalculatePoint/CalculatePoint.tsx'), 'utf8');
const calculatePointStyles = await readFile(join(sourceRoot, 'pages/Tools/CalculatePoint/CalculatePoint.scss'), 'utf8');
const sharedSortIcon = await readFile(join(sourceRoot, 'components/Commons/Tables/DataTableSortIcon.tsx'), 'utf8');
const statsRanking = await readFile(join(sourceRoot, 'pages/Sheets/StatsRanking/StatsRanking.tsx'), 'utf8');
const searchMoves = await readFile(join(sourceRoot, 'pages/Search/Moves/SearchMoves.tsx'), 'utf8');
const searchTypes = await readFile(join(sourceRoot, 'pages/Search/Types/Types.tsx'), 'utf8');
const dpsTdo = await readFile(join(sourceRoot, 'pages/Sheets/DpsTdo/DpsTdo.tsx'), 'utf8');
const statsInfo = await readFile(join(sourceRoot, 'pages/Tools/StatsInfo/StatsInfo.tsx'), 'utf8');
const findTable = await readFile(join(sourceRoot, 'pages/Tools/FindTable/FindTable.tsx'), 'utf8');
const customSortableTables = await Promise.all(
  ['components/Commons/Tables/Move/MoveTable.tsx', 'pages/PVP/Ranking/PVP.tsx', 'pages/PVP/Teams/PVP.tsx'].map((path) =>
    readFile(join(sourceRoot, path), 'utf8')
  )
);

assert.match(component, /className="rdt-v7-compat"/, 'Every data table must use the v8 width compatibility wrapper.');
assert.match(
  component,
  /headerSeparator=\{props\.headerSeparator \?\? false\}/,
  'The v8 header separator must preserve the v7 default unless a table explicitly enables it.'
);
assert.match(
  component,
  /progressSkeleton=\{props\.progressSkeleton \?\? false\}/,
  'The v8 skeleton must not replace the project loading component unless explicitly enabled.'
);
assert.match(
  component,
  /props\.noDataComponent !== undefined[\s\S]*props\.isShowSearch \|\| props\.filteredEmptyState[\s\S]*<TableEmptyState/,
  'Search and filter tables must use the shared empty state without replacing an explicit custom state.'
);
assert.match(component, /noDataComponent=\{isHeaderLoading \? <div[^>]+\/> : noDataComponent\}/);
assert.match(
  component,
  /querySelector<HTMLDivElement>\('\.rdt_TableHead'\)[\s\S]*persistTableHead=\{isHeaderLoading \|\| props\.persistTableHead\}[\s\S]*createPortal\([\s\S]*<TableLoadingProgress loading=\{isHeaderLoading\} label=\{headerLoadingLabel\} \/>[\s\S]*tableHead/,
  'Header loading must stay anchored to the real column headers while the table refreshes.'
);
assert.match(tableEmptyState, /SearchOffRoundedIcon/);
assert.match(tableEmptyState, /No results found/);
assert.match(tableEmptyState, /No data matches your current search or filters/);
assert.match(
  tableEmptyState,
  /tw-border-divider[\s\S]*tw-bg-surface-selected[\s\S]*tw-text-foreground-primary[\s\S]*tw-text-foreground-secondary/,
  'Filtered table empty states must use theme-aware design-system tokens.'
);
assert.match(
  component,
  /paginationComponent=\{props\.paginationComponent \?\? CustomDataTablePagination\}/,
  'All default data-table pagination controls must use the shared MUI design-system component.'
);
assert.match(
  component,
  /if \(sortColumns\.length === 0 && lastSortedColumnRef\.current\)[\s\S]*setSortReset[\s\S]*props\.onSort\?\.\(sortedColumn, direction/,
  'Shared data tables must restore the active column when v8 attempts to clear sorting.'
);
assert.match(
  component,
  /defaultSortFieldId=\{sortReset\?\.columnId \?\? props\.defaultSortFieldId\}[\s\S]*defaultSortAsc=\{sortReset \? sortReset\.direction === 'asc' : props\.defaultSortAsc\}/,
  'Shared data tables must cycle directly between ascending and descending sorting.'
);
assert.match(pagination, /<TablePagination/, 'Pagination must use MUI instead of the package native select.');
assert.match(
  pagination,
  /className="rdt-mui-pagination tw-border-0 /,
  'The shared data-table footer must not render its own border.'
);
assert.match(
  pagination,
  /paginationComponentOptions\?\.noRowsPerPage\s*\? \[\]/,
  'MUI pagination must preserve tables that intentionally hide the rows-per-page control.'
);
assert.match(
  styles,
  /\.rdt-v7-compat\s*\{[\s\S]*?\.rdt_responsiveWrapper\s*\{[\s\S]*?tw-min-w-0[\s\S]*?tw-max-w-full/,
  'The compatibility wrapper must prevent intrinsic table width from overlapping adjacent columns.'
);
assert.match(
  styles,
  /\.rdt-v7-compat\s*\{[\s\S]*?contain:\s*inline-size;/,
  'Table content must not enlarge its parent grid or table column.'
);
assert.match(
  styles,
  /\.rdt-v7-compat\s*\{[\s\S]*?\.rdt_responsiveWrapper\s*\{[\s\S]*?isolation:\s*isolate;/,
  'Sticky React Data Table headers must remain in the table scroll stacking context.'
);
assert.match(
  styles,
  /> div\s*\{[\s\S]*?--rdt-color-bg:\s*var\(--table-primary\) !important;[\s\S]*?--rdt-color-text-primary:\s*var\(--text-primary\) !important;/,
  'The v8 root must propagate application theme tokens to the table title, body, and pagination siblings.'
);
assert.match(
  styles,
  /\.rdt_wrapper,\s*\.rdt_Table\s*\{[\s\S]*?tw-min-w-fit[\s\S]*?tw-max-w-none/,
  'Inner v8 table wrappers must expand to the full column width so horizontal scrolling never exposes an unpainted surface.'
);
assert.match(
  styles,
  /\.rdt_header\s*\{[\s\S]*?color:\s*var\(--text-primary\);[\s\S]*?background-color:\s*var\(--custom-default\);/,
  'The nested v8 title header must retain the production v7 theme surface.'
);
assert.match(
  component,
  /display: 'block',[\s\S]*?minWidth: 0,[\s\S]*?maxWidth: '100%'/,
  'Table wrappers must not participate in intrinsic table sizing.'
);
assert.match(
  counterStyles,
  /\.rdt_TableCol,\s*\.rdt_TableCell,\s*\.rdt_TableCol_Sortable,\s*\.rdt_TableCell > \*\s*\{[^}]*tw-justify-center[^}]*tw-text-center/,
  'Counter headers and cells must retain their centered v7 alignment under the v8 class architecture.'
);
assert.match(
  counter,
  /<span className="tw-whitespace-nowrap tw-font-bold">\s*\{toFloatWithPadding\(row\.ratio/,
  'The primary percentage value in Best Pokémon Counter must use the design-system bold weight.'
);
assert.match(
  counter,
  /data-testid="counter-performance"[\s\S]*tw-whitespace-nowrap tw-font-bold[\s\S]*tw-flex-col[\s\S]*sm:tw-flex-row sm:tw-gap-1/,
  'Counter DPS values must stack their unit on mobile and return to one row at the small breakpoint.'
);
assert.equal(
  counter.match(/move-link-text[^"\n]*tw-break-normal[^"\n]*tw-text-wrap/g)?.length,
  2,
  'Counter move names must wrap at spaces without splitting a move word.'
);
assert.match(
  counter,
  /const hasValidCounterTarget = hasPokemonCounterStats\(props\.pokemonData\)/,
  'Counter availability must depend on the selected target battle stats.'
);
assert.match(
  counter,
  /<TableEmptyState[\s\S]*testId="counter-missing-stats-empty-state"[\s\S]*Counter data unavailable[\s\S]*missing the Pokémon GO Defense or typing/,
  'Missing battle data must explain why counters cannot be calculated.'
);
assert.match(
  counter,
  /const COUNTER_ROWS_PER_PAGE = 20;[\s\S]*limit: COUNTER_ROWS_PER_PAGE,[\s\S]*paginationPerPage=\{COUNTER_ROWS_PER_PAGE\}/,
  'The fixed-height counter table must bound each server page instead of mounting 100 image-heavy rows.'
);
assert.match(
  counter,
  /className="pokemon-sprite-counter"[\s\S]*loading="lazy"[\s\S]*decoding="async"/,
  'Counter sprites outside the nested scroll viewport must not be decoded eagerly.'
);
assert.doesNotMatch(
  counterStyles,
  /\.rdt_TableRow\s*\{[\s\S]*animation:/,
  'Counter rows must not retain one composited opacity animation layer per row while scrolling.'
);
assert.match(
  counter,
  /const isCanonicalCounterTargetReady = Boolean\([\s\S]*pokemonData\?\.fullName && props\.pokemonData\?\.form !== undefined[\s\S]*\)/,
  'Counter loading must accept the canonical empty-string Normal form while rejecting an incomplete body snapshot.'
);
assert.match(
  counter,
  /const resetPagination = useCallback\(\(\) => \{[\s\S]*if \(currentPageRef\.current === 1\) \{[\s\S]*return;[\s\S]*currentPageRef\.current = 1;[\s\S]*setResetPaginationToggle/,
  'Counter target changes must not feed redundant page-one resets back into the data table.'
);
assert.match(
  counter,
  /if \(skipStalePageRequest \|\| props\.isLoading \|\| isCounterTargetPending\) \{\s*return;/,
  'The temporary body snapshot must not close the skeleton or start a duplicate counter request.'
);
assert.match(
  counter,
  /<TableLoadingProgress loading=\{isUpdating\} label="Loading Pokémon counters" \/>/,
  'Counter loading must use the same lightweight header progress pattern as the PVP tables.'
);
assert.match(
  counter,
  /<TableLoadingProgress loading=\{isUpdating\}[\s\S]*<CustomDataTable[\s\S]*data=\{counterList\}/,
  'Counter refreshes must retain the latest rows beneath the header progress bar until new data arrives.'
);
assert.match(
  counter,
  /let latestCounterSnapshot:[\s\S]*useState<ICounterModel\[\]>\(\(\) => initialSnapshotRef\.current\?\.rows \?\? \[\]\)/,
  'Pokémon Detail remounts must reuse the latest completed Counter rows while the next target loads.'
);
assert.match(
  counter,
  /latestCounterSnapshot = \{[\s\S]*rows,[\s\S]*totalRows: data\.meta\.total,[\s\S]*\};[\s\S]*setCounterList\(rows\)/,
  'Counter snapshots must update only after the replacement request resolves successfully.'
);
assert.match(
  counter,
  /const counterTargetKey = \[[\s\S]*pokemonData\?\.id,[\s\S]*pokemonData\?\.fullName,[\s\S]*pokemonData\?\.form,[\s\S]*\]\.join\('\|'\)/,
  'Counter request identity must distinguish species and forms even when their battle stats match.'
);
assert.match(
  counter,
  /data-testid="counter-stale-interaction-guard"/,
  'Retained Counter rows must not accept stale interactions while their replacement is loading.'
);
const counterFailureReset =
  /\.catch\(\(error\) => \{\s*if \(!controller\.signal\.aborted && requestId === latestRequestRef\.current && !APIService\.isCancel\(error\)\) \{[^{}]*?setCounterList\(\[\]\);/;
assert.match(counter, counterFailureReset, 'Only an active request failure may clear stale Counter rows.');
assert.doesNotMatch(
  counter.replace(counterFailureReset, ''),
  /setCounterList\(\[\]\)|displayedCounterList/,
  'Counter refreshes must not blank the table while a replacement request is pending.'
);
assert.doesNotMatch(
  counter,
  /Skeleton|counter-initial-loading|counter-loading-skeleton/,
  'Counter loading must not mount a skeleton before or over the table.'
);
assert.match(
  searchMoves,
  /<CustomDataTable[\s\S]*filteredEmptyState[\s\S]*customColumns=/,
  'Move Search tables must explain empty external-filter results.'
);
assert.match(
  dpsTdo,
  /<CustomDataTable\s+persistTableHead\s+headerLoadingLabel=\{\s*isShowSpinner[\s\S]*filteredEmptyState/,
  'DPS/TDO must keep the column header mounted and show progress on initial loads and refreshes while preserving the filtered empty state.'
);
assert.equal(searchTypes.match(/headerLoadingLabel=\{\w+\.loading \?/g)?.length, 5);
assert.doesNotMatch(searchTypes, /progressPending|CircularProgressTable/);
assert.match(searchTypes, /const TYPE_RESULTS_PER_PAGE = 25;/);
assert.match(searchTypes, /limit: TYPE_RESULTS_PER_PAGE,/);
assert.equal(searchTypes.match(/paginationPerPage=\{TYPE_RESULTS_PER_PAGE\}/g)?.length, 5);
assert.match(
  statsInfo,
  /<CustomDataTable\s+persistTableHead\s+headerLoadingLabel=\{isLoading \? 'Loading IV rankings' : undefined\}/,
  'Stats Table must keep its column headers visible during requests.'
);
assert.doesNotMatch(statsInfo, /progressPending|CircularProgressTable/);
assert.doesNotMatch(
  statsInfo.match(/const clearStats = \(\) => \{([\s\S]*?)\n  \};/)?.[1] ?? '',
  /setIsLoading|setStatsBattle|setTotalRows/,
  'Clearing input filters must not start a loading bar or clear the current results without a request.'
);
assert.match(statsInfo, /<CustomDataTable[\s\S]*filteredEmptyState[\s\S]*title=\{`Stat Battle/);
assert.match(
  statsInfo,
  /selector: \(row\) => toNumber\(row\.level\),\s*cell: \(row\) => <PokemonLevel level=\{toNumber\(row\.level\)\} \/>/,
  'Stats Table must keep sorting numerically while displaying the shared Best Buddy badge.'
);
assert.equal(
  findTable.match(/cell: \(row\) => <PokemonLevel level=\{row\.level\} \/>/g)?.length,
  3,
  'All Find IV and CP result tables must display level modifiers consistently.'
);
const pokemonLevel = await readFile(join(sourceRoot, 'components/Info/PokemonLevel.tsx'), 'utf8');
assert.match(
  pokemonLevel,
  /level > maxPokemonLevel\(\) \?[\s\S]*<LabelBadge tone="info">Best Buddy<\/LabelBadge>[\s\S]*: \(\s*<>\{level\}<\/>/,
  'The Best Buddy badge must only appear above the configured normal level cap.'
);
assert.match(
  statsInfo,
  /const \[rowsPerPage, setRowsPerPage\] = useState\(25\)/,
  'Stats Table must request 25 rows on its initial page.'
);
assert.equal(
  findTable.match(/filteredEmptyState/g)?.length,
  2,
  'Find IV and Find CP must explain searches that return no legal level or IV rows.'
);
assert.match(
  counterStyles,
  /@media \(width <= 639px\)[\s\S]*\.rdt_TableCol:last-of-type,[\s\S]*\.rdt_TableCell:last-of-type[\s\S]*tw-px-1/,
  'The mobile percentage column must reclaim horizontal space from data-table cell padding.'
);
assert.match(
  moveTableStyles,
  /\.table-moves thead tr \+ tr th \{[\s\S]*top: 35px;[\s\S]*tw-z-2/,
  'Best Moves column headers must remain sticky below the Pokémon navigation stacking layer.'
);
assert.match(
  moveTableStyles,
  /\.table-moves-col \{[\s\S]*tw-isolate[\s\S]*tw-overflow-y-auto/,
  'Sticky move headers must remain in their vertical scroll stacking context.'
);
assert.doesNotMatch(
  moveTableStyles,
  /\.table-moves tbody tr\s*\{[\s\S]*animation:/,
  'Move rows must not retain composited opacity animation layers inside their nested scroll containers.'
);
assert.doesNotMatch(
  moveTableStyles,
  /\.table-moves thead tr \+ tr th \{[\s\S]*tw-z-10/,
  'Best Moves column headers must not float above the Pokémon navigation bar.'
);
assert.equal(
  moveTable.match(/<MoveTableLink move=\{value(?:\.fMove|\.cMove)?\} \/>/g)?.length,
  3,
  'Moves List and both Best Moves columns must use the same move link layout.'
);
assert.match(
  moveTable,
  /<LinkToTop[^\n]*tw-max-w-full tw-flex-wrap tw-items-center/,
  'The badge must align with the move when it fits and wrap within the cell when it does not.'
);
assert.match(
  moveTable,
  /type-icon-small ic tw-shrink-0 tw-whitespace-nowrap/,
  'The classification badge must wrap as a single item.'
);
assert.doesNotMatch(
  moveTable,
  /tw-align-text-bottom/,
  'Move rows must not retain the baseline alignment that offsets icons or classification badges vertically.'
);
assert.match(
  pokemonStyles,
  /\.prev-next-block \{[\s\S]*z-index: 3 !important/,
  'The Pokémon navigation bar must retain the higher stacking layer.'
);
assert.equal(
  calculatePoint.match(/className="tw-isolate tw-overflow-x-auto/g)?.length,
  5,
  'Every Breakpoint and Bulkpoint horizontal table scroller must isolate its sticky columns.'
);
assert.match(
  calculatePointStyles,
  /\.sticky-left \{[\s\S]*tw-sticky tw-left-0 tw-z-1[\s\S]*\.sticky-table-left tbody tr td:nth-child\(1\) \{[\s\S]*tw-sticky tw-left-0 tw-z-1/,
  'Breakpoint and Bulkpoint sticky columns must stay above data cells inside the isolated scroller.'
);
assert.match(
  statsRanking,
  /data-tag="allowRowEvents"[\s\S]*PokemonIconType[\s\S]*tw-pointer-events-none[\s\S]*PokemonTableIcon[\s\S]*tw-pointer-events-none/,
  'Stats Ranking Pokémon icons must forward custom-cell clicks to the v8 row selection handler.'
);
assert.match(
  statsRanking,
  /id: ColumnType\.Released,[\s\S]*data-tag="allowRowEvents"[\s\S]*DoneIcon[\s\S]*tw-pointer-events-none[\s\S]*CloseIcon[\s\S]*tw-pointer-events-none/,
  'Stats Ranking release icons must forward custom-cell clicks to the v8 row selection handler.'
);
assert.match(
  statsRanking,
  /id: ColumnType\.Type,[\s\S]*data-tag="allowRowEvents"[\s\S]*IconType[\s\S]*tw-mr-2 tw-pointer-events-none/,
  'Stats Ranking type images must forward custom-cell clicks to the v8 row selection handler.'
);
assert.match(
  statsRanking,
  /<LinkToTop[\s\S]*?to=\{`\/pokemon\/\$\{row\.num\}[\s\S]*?funcOnClick=\{\(event\) => event\.stopPropagation\(\)\}/,
  'Stats Ranking view links must navigate without also selecting the table row.'
);
assert.match(
  sharedSortIcon,
  /<path d="M12 19V5M6 11L12 5L18 11" \/>/,
  'Custom sortable tables must use the native v8 data-table arrow geometry.'
);
assert.match(
  sharedSortIcon,
  /style=\{\{ transform: direction === 'desc' \? 'rotate\(180deg\)' : 'rotate\(0deg\)' \}\}/,
  'The shared sort arrow must update its transform directly when the sort direction changes.'
);
for (const sortableTable of customSortableTables) {
  assert.match(sortableTable, /DataTableSortIcon/, 'Custom sortable tables must share the v8 sort icon.');
  assert.doesNotMatch(
    sortableTable,
    /ArrowDrop(?:Up|Down)Icon|Arrow(?:Upward|Downward)Icon|▲|▼/,
    'Custom sortable tables must not restore legacy sort arrows.'
  );
}

const sourceFiles = [];
const collectSourceFiles = async (directory) => {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await collectSourceFiles(path);
    else if (['.ts', '.tsx', '.js', '.jsx'].includes(extname(entry.name))) sourceFiles.push(path);
  }
};
await collectSourceFiles(sourceRoot);

const directImports = [];
let sharedTableUsages = 0;
for (const path of sourceFiles) {
  const contents = await readFile(path, 'utf8');
  if (path !== componentPath && /from\s*['"]react-data-table-component['"]/.test(contents)) {
    const importedDefault =
      /import\s+(?!type\b)[A-Za-z_$][\w$]*\s*(?:,|from)\s*['"]react-data-table-component['"]/.test(contents);
    if (importedDefault) directImports.push(relative(root, path));
  }
  sharedTableUsages += contents.match(/<CustomDataTable\b/g)?.length ?? 0;
}

assert.deepEqual(
  directImports,
  [],
  `Pages must use the shared compatibility component instead of rendering DataTable directly: ${directImports.join(', ')}`
);
assert.ok(sharedTableUsages >= 10, 'Expected the shared data table to cover the project table surfaces.');

console.log(`Data table v8 compatibility passed across ${sharedTableUsages} shared table usages.`);
