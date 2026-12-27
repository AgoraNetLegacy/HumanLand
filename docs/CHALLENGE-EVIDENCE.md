# World Challenges evidence snapshot

The directory displays a dated editorial selection of public statistics for four questions. The remaining 120 questions have no statistics in this edition. The signed practice library, AI research inputs, rent calculator and private workshop templates remain separate. Opening a workshop carries the question and optional place only. No figures, conclusions or citations are submitted on the member’s behalf.

## Source register · checked December 27, 2026

The [data file](../lib/investigations/evidence.ts) contains the source links used in the interface. The two CPI columns show published unadjusted percentage changes for the 12 months ending November 2025 and November 2026. A falling positive rate means slower growth. These rates do not measure price levels across countries, changes in wages or the situation of one household.

| Source | Scope and selection | Interpretation |
| --- | --- | --- |
| Statistics Canada, [2025](https://www150.statcan.gc.ca/n1/daily-quotidien/251215/t001a-eng.htm) and [2026](https://www150.statcan.gc.ca/n1/daily-quotidien/261214/t001a-eng.htm), table 1 | Canada, all items, shelter and energy | Last column. Energy includes motor fuel. Shelter includes owner costs. |
| Statistics Canada, [2025](https://www150.statcan.gc.ca/n1/daily-quotidien/251215/dq251215a-eng.htm) and [2026](https://www150.statcan.gc.ca/n1/daily-quotidien/261214/dq261214a-eng.htm) | Canada, groceries | Use food purchased from stores. The broader food index includes dining out. |
| Statistics Canada, [November 2026, table 2](https://www150.statcan.gc.ca/n1/daily-quotidien/261214/t002a-eng.htm) | All items for ten provinces | The three capital-city observations cannot stand in for entire territories. |
| U.S. Bureau of Labor Statistics, [2025](https://www.bls.gov/news.release/archives/cpi_12182025.htm) and [2026](https://www.bls.gov/news.release/archives/cpi_12102026.htm) | CPI-U, U.S. city average, table A. Table 4 covers the four [Census regions](https://www.census.gov/glossary/?term=Region) in 2026. | Use all items, shelter, food at home and energy. State and DC selections show their broader region for all items only. No regional match for territories. |
| [City of New Westminster, 2024 Interim Housing Needs Report](https://www.newwestcity.ca/media/file/interim-housing-needs-report-2024-final-2024-11-28#page=60) | Table 18, CMHC rental survey, two bedrooms, October 2013 and October 2023 | Nominal CAD, median monthly primary market rent. Table 19 distinguishes vacant and occupied units. Avoid treating their averages as medians. |
| [U.S. Census Bureau, Seattle QuickFacts](https://www.census.gov/quickfacts/fact/table/seattlecitywashington/HSG860223) | Median gross rent, 2020–2024, USD | Five-year estimate across unit sizes. QuickFacts updates periodically. Check the period before reuse. |

The rent measures differ in period, currency, household coverage and definition. Do not rank the cities by comparing them. Each city match requires the correct country, region and city name. A missing match means this edition lacks local coverage. No location lookup runs in the background.

## Updating or correcting a figure

1. Check the dated release, original table, units, geography, population and unadjusted annual column. Record any revision and the previous observation in the pull request. Check whether a second publication relies on the same dataset before treating it as independent support.
2. Review reuse terms and attribution. [Statistics Canada Open Licence](https://www.statcan.gc.ca/en/terms-conditions/open-licence) applies to Statistics Canada figures. Adapted from Statistics Canada, Consumer Price Index, November 2025 and November 2026. This does not constitute an endorsement by Statistics Canada of this product. See also [BLS reuse terms](https://www.bls.gov/opub/copyright-information.htm). Local entries use individual numeric facts and link to the original tables.
3. Update the source, dates, observations, limitations and tests together. Withdraw unsupported entries. Run the isolated tests and browser checks for matched places, unmatched places, country changes, clearing and small screens.
4. Seek independent human review before public release. The snapshot is manually maintained and has no automatic refresh or independent audit.
