# Data analysis track

Track `data` · "Data analysis" · icon `chart` · color `sw-5` · "Python, pandas, NumPy, statistics, analytics SQL and visualization."

**Pins:** Python 3.12+, NumPy 2, the stable pandas release on pandas.pydata.org at the time of writing (3.x, with Copy-on-Write; don't write questions that depend on pre-CoW chained-assignment behavior), Matplotlib 3 and seaborn 0.13+. For analytics SQL, use PostgreSQL syntax and say so.

## Sources

| Source                                                                                                                                             | License                      | Use                            |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ------------------------------ |
| [docs.python.org](https://docs.python.org/3/)                                                                                                      | PSF                          | Source of truth and references |
| [pandas.pydata.org](https://pandas.pydata.org/docs/), [numpy.org](https://numpy.org/doc/stable/)                                                   | BSD-3-Clause                 | Source of truth and references |
| [matplotlib.org](https://matplotlib.org), [seaborn.pydata.org](https://seaborn.pydata.org)                                                         | various                      | Facts and references           |
| [NIST/SEMATECH e-Handbook of Statistical Methods](https://www.itl.nist.gov/div898/handbook/)                                                       | US government                | Facts and references           |
| [alexeygrigorev/data-science-interviews](https://github.com/alexeygrigorev/data-science-interviews) (theory, SQL)                                  | CC BY 4.0                    | Adapt                          |
| [postgresql.org](https://www.postgresql.org/docs/current/) (window functions, aggregates)                                                          | PostgreSQL                   | Facts and references           |
| [Government Analysis Function](https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/) (data visualisation guidance) | Open Government Licence v3.0 | Facts and references           |

**Reference hosts:** `docs.python.org`, `pandas.pydata.org`, `numpy.org`, `matplotlib.org`, `seaborn.pydata.org`, `itl.nist.gov`, `postgresql.org`, `scikit-learn.org`, `en.wikipedia.org` (statistics and visualization concepts only, such as misleading graphs), `analysisfunction.civilservice.gov.uk` (the UK Government Analysis Function's data visualisation guidance, for chart titles, annotation and dashboards).

**Code:** `python` and `sql`.

## Categories

### Python for data (`python-data`) · icon `code` · color `sw-4`

"The Python you need for analysis: types, collections, comprehensions, functions and files."

- `types` (4): mutability, `int`/`float` precision, `None`, truthiness, `is` vs. `==`.
- `collections` (6): lists, tuples, dicts, sets, slicing, `dict.get`, `collections.Counter`/`defaultdict`.
- `comprehensions` (5): list, dict and set comprehensions, generator expressions, laziness.
- `functions` (5): default arguments (the mutable default trap), `*args`/`**kwargs`, lambdas, `sorted(key=)`.
- `iteration` (4): `enumerate`, `zip`, `itertools` basics, `range`.
- `strings` (4): f-strings and format specs, `split`/`join`/`strip`, string methods for cleaning.
- `files` (4): `with open`, `csv` and `json` modules, `pathlib`, encodings.
- `errors` (3): exceptions, `try`/`except`/`else`/`finally`, not swallowing errors.
- `dates` (3): `datetime`, time zones, parsing and formatting.
- `environment` (2): virtual environments, notebooks vs. scripts, reproducibility.

### pandas (`pandas`) · icon `grid` · color `sw-5`

"Series and DataFrames, selection, cleaning, grouping, joins, reshaping and time series."

- `structures` (4): `Series` vs. `DataFrame`, the index, dtypes, `info`/`describe`/`head`.
- `selection` (7): `[]` vs. `.loc` vs. `.iloc`, boolean masks, `query`, label vs. position slicing (inclusive end with `.loc`).
- `cleaning` (6): `isna`, `dropna` vs. `fillna`, duplicates, `astype`, string methods with `.str`, categoricals.
- `groupby` (7): split-apply-combine, `agg` with several functions, `transform` vs. `agg` vs. `apply`, `size` vs. `count`, named aggregation.
- `joins` (5): `merge` (how, on, suffixes, `validate`), `concat`, `join` on the index, many-to-many row blow-up.
- `reshaping` (4): `pivot` vs. `pivot_table`, `melt`, `stack`/`unstack`, `crosstab`.
- `time-series` (4): `to_datetime`, `DatetimeIndex`, `resample`, `rolling`, `shift`.
- `cow` (3): Copy-on-Write, views vs. copies, why chained assignment doesn't modify the original.

### NumPy (`numpy`) · icon `cpu` · color `sw-9`

"Arrays, dtypes, indexing, broadcasting, vectorization and linear algebra basics."

- `arrays` (5): `ndarray` vs. list, creating arrays (`arange`, `linspace`, `zeros`), shape, `ndim`, dtype.
- `dtypes` (4): integer overflow, float precision, type promotion, `astype`.
- `indexing` (7): slicing returns views, fancy indexing returns copies, boolean masks, `np.where`.
- `broadcasting` (7): the broadcasting rules, shapes that broadcast and ones that don't, adding axes with `None`/`newaxis`.
- `vectorization` (5): ufuncs, avoiding Python loops, `axis` in reductions (`sum(axis=0)`).
- `reshaping` (5): `reshape` (with `-1`), `ravel` vs. `flatten`, transpose, `concatenate`/`stack`.
- `linalg` (4): `@` vs. `*`, `dot`, solving linear systems, `np.linalg`.
- `random` (3): `default_rng`, seeds and reproducibility, sampling.

### Statistics & probability (`statistics`) · icon `target` · color `sw-3`

"Descriptive statistics, distributions, probability, hypothesis tests, A/B tests and regression."

- `descriptive` (6): mean vs. median vs. mode, skew and outliers, variance and standard deviation, percentiles and IQR.
- `probability` (6): independence, conditional probability, Bayes' theorem (base rates), expected value.
- `distributions` (6): normal, binomial, Poisson, uniform, the central limit theorem, standard error.
- `inference` (6): confidence intervals (what 95% really means), sampling bias, sample size.
- `hypothesis-testing` (7): null and alternative hypotheses, p-values (and what they aren't), type I and II errors, power, t-test vs. chi-square.
- `ab-testing` (4): randomization, peeking, multiple comparisons, practical vs. statistical significance.
- `correlation` (5): correlation vs. causation, Pearson vs. Spearman, confounders, Simpson's paradox, linear regression and R².

### Analytics SQL (`analytics-sql`) · icon `database` · color `sw-7`

"CTEs, window functions, ranking, running totals, date handling and analytical query patterns."

- `ctes` (5): `WITH`, chaining CTEs, recursive CTEs for hierarchies and date series.
- `window-functions` (8): `OVER`, `PARTITION BY` vs. `GROUP BY`, `ORDER BY` within a window, frames (`ROWS` vs. `RANGE`).
- `ranking` (5): `ROW_NUMBER` vs. `RANK` vs. `DENSE_RANK`, top N per group, `NTILE`.
- `offsets` (4): `LAG`/`LEAD`, period-over-period change, `FIRST_VALUE`.
- `running-totals` (4): cumulative sums, moving averages, the default frame trap.
- `dates` (5): `DATE_TRUNC`, intervals, generating date series to fill gaps, time zones.
- `aggregation` (5): conditional aggregation (`FILTER`, `CASE`), `COUNT(DISTINCT)`, percentiles, `GROUPING SETS`/`ROLLUP`.
- `patterns` (4): funnels, retention cohorts, deduplication, sessionization.

### Data visualization (`data-viz`) · icon `chart` · color `sw-11`

"Choosing charts, encoding data honestly, color, and plotting with Matplotlib and seaborn."

- `chart-choice` (8): comparisons (bars), trends (lines), distributions (histograms, box plots), relationships (scatter), part-to-whole, when not to use a pie chart.
- `encoding` (5): position vs. length vs. angle vs. area, preattentive attributes, small multiples.
- `honesty` (5): truncated axes on bar charts, dual axes, log scales, aspect ratio, cherry-picked ranges.
- `color` (5): sequential vs. diverging vs. categorical palettes, colorblind-safe palettes, avoiding rainbow maps.
- `matplotlib` (7): Figure vs. Axes, the object-oriented vs. `pyplot` interfaces, subplots, labels, saving figures.
- `seaborn` (5): figure-level vs. axes-level functions, `hue`, `histplot`/`boxplot`/`scatterplot`, tidy (long-form) data.
- `storytelling` (5): titles that state the finding, annotation, decluttering, dashboards vs. reports.

## Attribution and provenance

The questions were written with AI assistance for DevQuiz, against the official docs. A separate agent then fact-checked each file:

- ran every Python, pandas, NumPy, Matplotlib and seaborn snippet (Python 3.14 kept to 3.12 behavior, pandas 3.1, NumPy 2.5, Matplotlib 3.11, seaborn 0.13) and inspected the real outputs and objects
- recomputed every statistics answer with SciPy and a simulation
- ran every analytics query against PostgreSQL 18, keeping only answers that also hold on 17

A maintainer reviewed a sample. PostgreSQL links point at the version 17 docs.

One question was adapted from **[alexeygrigorev/data-science-interviews](https://github.com/alexeygrigorev/data-science-interviews)** (CC BY 4.0, Alexey Grigorev and contributors), rewritten and corrected against the docs:

- `technical.md`, SQL question 8: click-through rate per ad from an events table (became the `COUNT(CASE … ELSE 0 END)` bug in `analytics-sql.json`)
