# DE Hub — Semantic Extraction & Quality Validation Report

## Summary Metrics

- **JSON Content Files Validated**: 29 / 29 (+ `miniProjectsData.js`: 14 projects)
- **Total Documents Processed**: 136
- **Semantic Sections Built**: 4567
- **Code Blocks Extracted**: 3596 (`769` OCR-recovered)
- **Languages Detected**: `Python` (1211), `SQL` (1167), `PySpark` (610), `Scala` (237), `Text` (221), `Bash` (139), `JavaScript` (5), `Java` (3), `JSON` (3)
- **Structured Tables / Steps / Outputs**: 462 tables · 179 step sequences · 347 outputs
- **Critical Schema / Leak Errors**: **0**
- **Quality / Review Warnings**: **801** across `60` source-flagged sections

## Warning Breakdown by Category

- **PYTHON_SYNTAX**: 496
- **UNBALANCED_BRACKETS**: 218
- **SOURCE_REVIEW_FLAG**: 68
- **PYTHON_INDENT**: 12
- **DANGLING_LABEL**: 3
- **LANG_LABEL**: 3
- **DUPLICATE_SECTION**: 1

## Detailed Review Items (Top 60)

- **[UNBALANCED_BRACKETS]** `docs/data/core/data-warehousing.json` → `data-warehosuing` (*When to Use?*): Unmatched ')' in SQL: SELECT * FROM customers WHERE id = 100)
- **[UNBALANCED_BRACKETS]** `docs/data/core/data-warehousing.json` → `data-warehosuing` (*When to Use?*): Unmatched ')' in SQL: SELECT SUM(revenue) FROM sales)
- **[PYTHON_SYNTAX]** `docs/data/core/dsa.json` → `dsa-notes` (*Why Use Stacks?*): Line 3: invalid syntax |     self.stack =
- **[PYTHON_SYNTAX]** `docs/data/core/dsa.json` → `dsa-notes` (*Why Use Queues?*): Line 3: invalid syntax |     self.queue =
- **[PYTHON_SYNTAX]** `docs/data/core/dsa.json` → `dsa-notes` (*Why Use Hashing?*): Line 10: invalid syntax |       self.table[index] =
- **[SOURCE_REVIEW_FLAG]** `docs/data/core/pyspark.json` → `pyspark-cheatsheet` (*PYSPARK CHEATSHEET*): OCR Python block near line 3 may reflect source clipping or OCR syntax discrepancy (unexpected indent).
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-cheatsheet` (*PYSPARK CHEATSHEET*): Line 3: unexpected indent |                 Creating a Resilient Distributed Dataset (RD
- **[SOURCE_REVIEW_FLAG]** `docs/data/core/pyspark.json` → `pyspark-cheatsheet` (*HANDLING MISSING DATA*): OCR Python block near line 1 may reflect source clipping or OCR syntax discrepancy (invalid syntax).
- **[SOURCE_REVIEW_FLAG]** `docs/data/core/pyspark.json` → `pyspark-cheatsheet` (*HANDLING MISSING DATA*): OCR Python block near line 10 may reflect source clipping or OCR syntax discrepancy (EOL while scanning string literal).
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-cheatsheet` (*HANDLING MISSING DATA*): Line 1: invalid syntax | spark.sql() function.
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-cheatsheet` (*HANDLING MISSING DATA*): Line 10: EOL while scanning string literal | results_join = spark.sql("SELECT p.FirstName, p.LastName, l.
- **[SOURCE_REVIEW_FLAG]** `docs/data/core/pyspark.json` → `pyspark-cheatsheet` (*READING AND WRITING DATA*): OCR Python block near line 1 may reflect source clipping or OCR syntax discrepancy (invalid syntax).
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-cheatsheet` (*READING AND WRITING DATA*): Line 1: invalid syntax | df=spark.read.format("avro").load("<path>") df.write.format(
- **[SOURCE_REVIEW_FLAG]** `docs/data/core/pyspark.json` → `pyspark-cheatsheet` (*DEALING WITH SCHEMA DURING DATA INGESTION*): OCR Python block near line 3 may reflect source clipping or OCR syntax discrepancy (unexpected indent).
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-cheatsheet` (*DEALING WITH SCHEMA DURING DATA INGESTION*): Line 3: unexpected indent |     schema = StructType([
- **[UNBALANCED_BRACKETS]** `docs/data/core/pyspark.json` → `pyspark-cheatsheet` (*DEALING WITH SCHEMA DURING DATA INGESTION*): Unmatched ')' in PySpark: from pyspark.sql.types import StructType, StructField, 
- **[SOURCE_REVIEW_FLAG]** `docs/data/core/pyspark.json` → `pyspark-cheatsheet` (*TRANSFORMATIONS ON DSTREAMS*): OCR Python block near line 1 may reflect source clipping or OCR syntax discrepancy (EOL while scanning string literal).
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-cheatsheet` (*TRANSFORMATIONS ON DSTREAMS*): Line 1: EOL while scanning string literal | spark.sql("CREATE TABLE IF NOT EXISTS employees (name STRING
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-cheatsheet` (*TRANSFORMATIONS ON DSTREAMS*): Line 1: EOL while scanning string literal | spark.sql("CREATE TABLE employees (name STRING, age INT) PAR
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-cheatsheet` (*TRANSFORMATIONS ON DSTREAMS*): Line 1: EOL while scanning string literal | spark.sql("LOAD DATA LOCAL INPATH 'input/file/path' INTO TAB
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `scenario-based-q-a` (*1. Find the top N most frequent words in a large text f*): Line 1: invalid syntax | return the top N most common words.
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `scenario-based-q-a` (*10. Calculate Running Total of Stock Prices for Each Sy*): Line 3: invalid syntax | window_spec =
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `scenario-based-q-a` (*23. Replace Department Name 'Finance' with 'Financial S*): Line 2: EOL while scanning string literal | df_updated = df.withColumn("department", when(col("departmen
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `scenario-based-q-a` (*Q57. Problem Explanation:*): Line 2: invalid syntax | windowSpec =
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `scenario-based-q-a` (*Q63. Problem Explanation:*): Line 2: invalid syntax | windowSpec =
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `100-pyspark-functions` (*100 PYSPARK FUNCTIONS 1. Create an empty DataFrame*): Line 4: invalid syntax | empty_df = spark.createDataFrame( , "id INT, name STRING")
- **[SOURCE_REVIEW_FLAG]** `docs/data/core/pyspark.json` → `data-cleaning` (*DATA CLEANING IN PYSPARK Data Cleaning with Apache Spark Spa*): OCR Python block near line 1 may reflect source clipping or OCR syntax discrepancy (EOL while scanning string literal).
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `data-cleaning` (*DATA CLEANING IN PYSPARK Data Cleaning with Apache Spar*): Line 1: EOL while scanning string literal | aa_dfw_df = spark.read.format('csv').options(Header=True).lo
- **[UNBALANCED_BRACKETS]** `docs/data/core/pyspark.json` → `data-cleaning` (*DATA CLEANING IN PYSPARK Data Cleaning with Apache Spar*): Unmatched ']' in PySpark: aa_dfw_df = spark.read.format('csv').options(Header=Tru
- **[SOURCE_REVIEW_FLAG]** `docs/data/core/pyspark.json` → `data-cleaning` (*YARN*): OCR Python block near line 4 may reflect source clipping or OCR syntax discrepancy (invalid syntax).
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `data-cleaning` (*YARN*): Line 4: invalid syntax |   df = spark.read.format('csv').load('datafile').schema(sche
- **[UNBALANCED_BRACKETS]** `docs/data/core/pyspark.json` → `data-cleaning` (*YARN*): Unclosed ([ in PySpark: schema = StructType([
  StructField('name', StringType(
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `data-cleaning` (*YARN*): Line 4: invalid syntax | final_count = annotations_df_filtered.count()
- **[UNBALANCED_BRACKETS]** `docs/data/core/pyspark.json` → `data-cleaning` (*YARN*): Unclosed (((((( in PySpark: # Remove any rows containing fewer than 5 fields
annota
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `etl-processes-using-pyspark` (*1. Environment Setup and SparkSession Creation*): Line 1: cannot assign to True | inferSchema=True, header=True)
- **[UNBALANCED_BRACKETS]** `docs/data/core/pyspark.json` → `etl-processes-using-pyspark` (*1. Environment Setup and SparkSession Creation*): Unmatched ')' in PySpark: inferSchema=True, header=True)
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `etl-processes-using-pyspark` (*3. Data Transformation*): Line 1: unmatched ')' | df['column'].cast('new_type'))
- **[UNBALANCED_BRACKETS]** `docs/data/core/pyspark.json` → `etl-processes-using-pyspark` (*3. Data Transformation*): Unmatched ')' in PySpark: df['column'].cast('new_type'))
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `etl-processes-using-pyspark` (*7. Data Loading*): Line 1: unmatched ')' | df1['id'] == df2['id'])
- **[UNBALANCED_BRACKETS]** `docs/data/core/pyspark.json` → `etl-processes-using-pyspark` (*7. Data Loading*): Unmatched ')' in PySpark: df1['id'] == df2['id'])
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `etl-processes-using-pyspark` (*20. Working with Dates and Times*): Line 1: unmatched ')' | F.expr('interval 1 day'))
- **[UNBALANCED_BRACKETS]** `docs/data/core/pyspark.json` → `etl-processes-using-pyspark` (*20. Working with Dates and Times*): Unmatched ')' in PySpark: F.expr('interval 1 day'))
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `etl-processes-using-pyspark` (*20. Working with Dates and Times*): Line 1: unmatched ')' | F.trunc('month', 'date_col'))
- **[UNBALANCED_BRACKETS]** `docs/data/core/pyspark.json` → `etl-processes-using-pyspark` (*20. Working with Dates and Times*): Unmatched ')' in PySpark: F.trunc('month', 'date_col'))
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `etl-processes-using-pyspark` (*21. Handling Nested and Complex Structures*): Line 1: unmatched ')' | F.regexp_extract('text_col', '(pattern)', 1))
- **[UNBALANCED_BRACKETS]** `docs/data/core/pyspark.json` → `etl-processes-using-pyspark` (*21. Handling Nested and Complex Structures*): Unmatched ')' in PySpark: F.regexp_extract('text_col', '(pattern)', 1))
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `etl-processes-using-pyspark` (*21. Handling Nested and Complex Structures*): Line 1: unmatched ')' | F.rank().over(windowSpec))
- **[UNBALANCED_BRACKETS]** `docs/data/core/pyspark.json` → `etl-processes-using-pyspark` (*21. Handling Nested and Complex Structures*): Unmatched ')' in PySpark: F.rank().over(windowSpec))
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `etl-processes-using-pyspark` (*28. Advanced Spark SQL Techniques*): Line 1: EOL while scanning string literal | df.createOrReplaceTempView('temp_view'); spark.sql('SELECT *
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-concepts-overall` (*PYSPARK CONCEPTS Union and UnionByName transformation C*): Line 6: EOL while scanning string literal | data_frame2 = spark.createDataFrame( [("Naveen", 91.123), ("
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-concepts-overall` (*Employee_Name • Age • Department • Salary • 1 Nitya 28 *): Line 1: invalid syntax | Using cume_dist():
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-concepts-overall` (*Employee_Name • Age • Department • Salary • cume_dist •*): Line 1: invalid syntax | Using lag()
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-concepts-overall` (*Employee_Name • Age • Department • Salary • Lag •*): Line 1: invalid syntax | Using lead()
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-concepts-overall` (*Roll_No • Student_Name • Subject • Marks • row_number •*): Line 1: invalid syntax | Using rank()
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-concepts-overall` (*Roll_No • Student_Name • Subject • Marks • rank •*): Line 1: invalid syntax | Using percent_rank()
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-concepts-overall` (*date and timestamp functions in timestamp*): Line 9: EOL while scanning string literal | df = spark.createDataFrame([["1", "2019-07-01 12:01:19.000"]
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-concepts-overall` (*id • to_date(input_timestamp) • 1 1 2019-07-01 2 2 2019*): Line 1: invalid syntax | Select top N rows from each group
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-concepts-overall` (*employee_name • department • Salary • 1 Nitya Sales 300*): Line 2: invalid syntax | df1 = df.withColumn("row", row_number().over(windowSpec)) df
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-concepts-overall` (*ID • NAME • Company • ID • salary • department •*): Line 2: EOL while scanning string literal | spark.sql("select * from student INNER JOIN department on st
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-concepts-overall` (*Filter Columns with None or Null Values the dataframes *): Line 1: illegal target for annotation | df.filter(condition) : This function returns the new datafra
