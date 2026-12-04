# DE Hub — Semantic Extraction & Quality Validation Report

## Summary Metrics

- **JSON Content Files Validated**: 29 / 29 (+ `miniProjectsData.js`: 14 projects)
- **Total Documents Processed**: 136
- **Semantic Sections Built**: 5050
- **Code Blocks Extracted**: 3527 (`770` OCR-recovered)
- **Languages Detected**: `Python` (1223), `SQL` (1142), `PySpark` (583), `Scala` (230), `Text` (199), `Bash` (139), `JavaScript` (5), `Java` (3), `JSON` (3)
- **Structured Tables / Steps / Outputs**: 462 tables · 155 step sequences · 349 outputs
- **Critical Schema / Leak Errors**: **0**
- **Quality / Review Warnings**: **763** across `59` source-flagged sections

## Warning Breakdown by Category

- **PYTHON_SYNTAX**: 466
- **UNBALANCED_BRACKETS**: 211
- **SOURCE_REVIEW_FLAG**: 68
- **PYTHON_INDENT**: 12
- **DANGLING_LABEL**: 3
- **LANG_LABEL**: 3

## Detailed Review Items (Top 60)

- **[UNBALANCED_BRACKETS]** `docs/data/core/data-modeling.json` → `data-modeling` (*RETURNS BOOLEAN*): Unmatched ')' in SQL: SELECT 1 FROM Order_Items oi
JOIN Orders o ON oi.order_
- **[PYTHON_SYNTAX]** `docs/data/core/dsa.json` → `dsa-notes` (*3. 4. Is Empty: Check if the stack is empty. Peek/Top: *): Line 2: expected an indented block |   def __init__(self):
- **[PYTHON_SYNTAX]** `docs/data/core/dsa.json` → `dsa-notes` (*3. 4. Is Empty: Check if the stack is empty. Peek/Top: *): Line 3: unindent does not match any outer indentation level |   def pop(self):
- **[PYTHON_SYNTAX]** `docs/data/core/dsa.json` → `dsa-notes` (*3. 4. Is Empty: Check if the queue is empty. Front: Ret*): Line 2: expected an indented block |   def __init__(self):
- **[PYTHON_SYNTAX]** `docs/data/core/dsa.json` → `dsa-notes` (*3. 4. Is Empty: Check if the queue is empty. Front: Ret*): Line 3: unindent does not match any outer indentation level |   def dequeue(self):
- **[PYTHON_SYNTAX]** `docs/data/core/dsa.json` → `dsa-notes` (*4. Search: Retrieves an element from the hash table usi*): Line 10: invalid syntax |       self.table[index] =
- **[PYTHON_SYNTAX]** `docs/data/core/dsa.json` → `dsa-notes` (*4. Search: Retrieves an element from the hash table usi*): Line 9: unindent does not match any outer indentation level |   def search(self, key):
- **[PYTHON_SYNTAX]** `docs/data/core/dsa.json` → `dsa-notes` (*1. 2. 3. 4. Insertion: Add a new node to the list (at h*): Line 2: unexpected indent |   while current.next:
- **[PYTHON_SYNTAX]** `docs/data/core/dsa.json` → `dsa-notes` (*1. 2. 3. 4. Insertion: Add a new node to the list (at h*): Line 2: unexpected indent |     while current and current.data != key:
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
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `scenario-based-q-a` (*23. Replace Department Name 'Finance' with 'Financial S*): Line 2: EOL while scanning string literal | df_updated = df.withColumn("department", when(col("departmen
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `100-pyspark-functions` (*1. Create an empty DataFrame*): Line 4: invalid syntax | empty_df = spark.createDataFrame( , "id INT, name STRING")
- **[SOURCE_REVIEW_FLAG]** `docs/data/core/pyspark.json` → `data-cleaning` (*Data Cleaning with Apache Spark*): OCR Python block near line 1 may reflect source clipping or OCR syntax discrepancy (EOL while scanning string literal).
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `data-cleaning` (*Data Cleaning with Apache Spark*): Line 1: EOL while scanning string literal | aa_dfw_df = spark.read.format('csv').options(Header=True).lo
- **[UNBALANCED_BRACKETS]** `docs/data/core/pyspark.json` → `data-cleaning` (*Data Cleaning with Apache Spark*): Unmatched ']' in PySpark: aa_dfw_df = spark.read.format('csv').options(Header=Tru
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
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-concepts-overall` (*Union and UnionByName transformation*): Line 6: EOL while scanning string literal | data_frame2 = spark.createDataFrame( [("Naveen", 91.123), ("
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-concepts-overall` (*date and timestamp functions in timestamp*): Line 9: EOL while scanning string literal | df = spark.createDataFrame([["1", "2019-07-01 12:01:19.000"]
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-concepts-overall` (*2 2 2019-06-24*): Line 1: invalid syntax | Select top N rows from each group
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-concepts-overall` (*employee_name • department • Salary •*): Line 2: invalid syntax | df1 = df.withColumn("row", row_number().over(windowSpec)) df
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-concepts-overall` (*ID • NAME • Company • ID • salary • department •*): Line 1: EOL while scanning string literal | spark.sql("select * from student INNER JOIN department on st
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-concepts-overall` (*Filter Columns with None or Null Values*): Line 1: illegal target for annotation | df.filter(condition) : This function returns the new datafra
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pyspark-concepts-overall` (*Filter Columns with None or Null Values*): Line 1: illegal target for annotation | df.column_name.isNotNull() : This function is used to filter
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pysaprk-theory-56-q-a` (*DRIVER*): Line 2: invalid syntax | sc = SparkContext("local", "Spark") from pyspark import Spar
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pysaprk-theory-56-q-a` (*DRIVER*): Line 1: invalid syntax | sc.stop() print(sc.appName)
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pysaprk-theory-56-q-a` (*DRIVER*): Line 2: unexpected indent |                 rdd2 = rdd.coalesce(4)
- **[PYTHON_SYNTAX]** `docs/data/core/pyspark.json` → `pysaprk-theory-56-q-a` (*DRIVER*): Line 1: invalid syntax | df1 =
