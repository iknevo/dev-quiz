/** The Data analysis track. Sources, pins and syllabus: README.md. */
import { definePack } from "../pack";

import analyticsSql from "./analytics-sql.json";
import dataViz from "./data-viz.json";
import numpy from "./numpy.json";
import pandas from "./pandas.json";
import pythonData from "./python-data.json";
import statistics from "./statistics.json";

export const data = definePack({
  track: {
    name: "Data analysis",
    slug: "data",
    description: "Python, pandas, NumPy, statistics, analytics SQL and visualization.",
    icon: "chart",
    color: "sw-5",
    isPublished: true,
  },
  categories: [
    {
      name: "Python for data",
      slug: "python-data",
      description:
        "The Python you need for analysis: types, collections, comprehensions, functions and files.",
      icon: "code",
      color: "sw-4",
      isPublished: true,
    },
    {
      name: "pandas",
      slug: "pandas",
      description:
        "Series and DataFrames, selection, cleaning, grouping, joins, reshaping and time series.",
      icon: "grid",
      color: "sw-5",
      isPublished: true,
    },
    {
      name: "NumPy",
      slug: "numpy",
      description:
        "Arrays, dtypes, indexing, broadcasting, vectorization and linear algebra basics.",
      icon: "cpu",
      color: "sw-9",
      isPublished: true,
    },
    {
      name: "Statistics & probability",
      slug: "statistics",
      description:
        "Descriptive statistics, distributions, probability, hypothesis tests, A/B tests and regression.",
      icon: "target",
      color: "sw-3",
      isPublished: true,
    },
    {
      name: "Analytics SQL",
      slug: "analytics-sql",
      description:
        "CTEs, window functions, ranking, running totals, date handling and analytical query patterns.",
      icon: "database",
      color: "sw-7",
      isPublished: true,
    },
    {
      name: "Data visualization",
      slug: "data-viz",
      description:
        "Choosing charts, encoding data honestly, color, and plotting with Matplotlib and seaborn.",
      icon: "chart",
      color: "sw-11",
      isPublished: true,
    },
  ],
  files: [
    { name: "data/python-data", data: pythonData },
    { name: "data/pandas", data: pandas },
    { name: "data/numpy", data: numpy },
    { name: "data/statistics", data: statistics },
    { name: "data/analytics-sql", data: analyticsSql },
    { name: "data/data-viz", data: dataViz },
  ],
  tags: {
    "python-data": [
      "types",
      "collections",
      "comprehensions",
      "functions",
      "iteration",
      "strings",
      "files",
      "errors",
      "dates",
      "environment",
    ],
    pandas: [
      "structures",
      "selection",
      "cleaning",
      "groupby",
      "joins",
      "reshaping",
      "time-series",
      "cow",
    ],
    numpy: [
      "arrays",
      "dtypes",
      "indexing",
      "broadcasting",
      "vectorization",
      "reshaping",
      "linalg",
      "random",
    ],
    statistics: [
      "descriptive",
      "probability",
      "distributions",
      "inference",
      "hypothesis-testing",
      "ab-testing",
      "correlation",
    ],
    "analytics-sql": [
      "ctes",
      "window-functions",
      "ranking",
      "offsets",
      "running-totals",
      "dates",
      "aggregation",
      "patterns",
    ],
    "data-viz": [
      "chart-choice",
      "encoding",
      "honesty",
      "color",
      "matplotlib",
      "seaborn",
      "storytelling",
    ],
  },
  referenceHosts: [
    "docs.python.org",
    "pandas.pydata.org",
    "numpy.org",
    "matplotlib.org",
    "seaborn.pydata.org",
    "itl.nist.gov",
    "postgresql.org",
    "scikit-learn.org",
    "en.wikipedia.org",
    "analysisfunction.civilservice.gov.uk",
  ],
});
