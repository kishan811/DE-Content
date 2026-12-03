// Original content curated by Kishan Singhal
// Source folder: MINI PROJECTS/ (PROJECT 1.pdf - PROJECT 14.pdf & DATASETS to PRACTICE/DATASETs.pdf)

export const MINI_PROJECTS = [
  {
    id: 'project-1',
    number: 1,
    sourceFile: 'PROJECT 1.pdf',
    title: 'Creating an ETL Data Pipeline on Google Cloud with Cloud Data Fusion & Airflow',
    summary:
      'Explore building an end-to-end ETL pipeline in Google Cloud: extract synthetic employee data with Python Faker, stage in GCS, mask & transform sensitive fields in Cloud Data Fusion orchestrated by Composer/Airflow, load into BigQuery, and visualize in Looker Studio.',
    techStack: ['Python', 'GCS', 'Cloud Data Fusion', 'Composer/Airflow', 'BigQuery', 'Looker Studio'],
    categories: ['Airflow / Composer', 'BigQuery & Looker', 'Video', 'GitHub'],
    pipelineStages: [
      { role: 'Generate', name: 'Python Faker' },
      { role: 'Stage', name: 'Cloud Storage' },
      { role: 'Transform', name: 'Cloud Data Fusion' },
      { role: 'Orchestrate', name: 'Airflow / Composer' },
      { role: 'Warehouse', name: 'BigQuery' },
      { role: 'Visualize', name: 'Looker Studio' }
    ],
    steps: [
      'Extract dummy employee data using the Python Faker library and store it in a Google Cloud Storage (GCS) bucket.',
      'Create a Cloud Fusion instance to set up your data pipeline.',
      'Use Data Fusion to build a robust pipeline, transform data, mask sensitive information, and load it into BigQuery.',
      'Visualize your data in Looker Studio to bring insights to life.'
    ],
    links: [
      {
        type: 'video',
        label: 'YouTube Video Tutorial',
        url: 'https://www.youtube.com/watch?v=lMaZnZldxcE'
      },
      {
        type: 'github',
        label: 'Source Code (GitHub)',
        url: 'https://github.com/vishal-bulbule/etl-pipeline-datafusion-airflow'
      }
    ]
  },
  {
    id: 'project-2',
    number: 2,
    sourceFile: 'PROJECT 2.pdf',
    title: 'Cricket Statistics Data Pipeline in Google Cloud using Airflow',
    summary:
      'Build an automated cricket analytics pipeline on GCP that fetches live stats from the Cricbuzz API using Python, lands CSVs in GCS, triggers a Cloud Function to launch a Dataflow job into BigQuery, and powers Looker Studio dashboards.',
    techStack: ['Python', 'Cricbuzz API', 'GCS', 'Cloud Functions', 'Dataflow', 'Airflow', 'BigQuery', 'Looker Studio'],
    categories: ['Airflow / Composer', 'Dataflow / Beam', 'BigQuery & Looker', 'Video', 'GitHub'],
    pipelineStages: [
      { role: 'Ingest', name: 'Cricbuzz API (Python)' },
      { role: 'Stage', name: 'Cloud Storage (CSV)' },
      { role: 'Trigger', name: 'Cloud Function' },
      { role: 'Process', name: 'Dataflow Job' },
      { role: 'Warehouse', name: 'BigQuery' },
      { role: 'Dashboard', name: 'Looker Studio' }
    ],
    steps: [
      'Data Retrieval: Fetch data from the Cricbuzz API using Python.',
      'Storing Data in GCS: Store the fetched data in a CSV file in Google Cloud Storage (GCS).',
      'Cloud Function Trigger: Create a Cloud Function that triggers upon file upload to the GCS bucket, initiating a Dataflow job.',
      'Cloud Function Execution: The Cloud Function triggers a Dataflow job to load the data from GCS into BigQuery.',
      'Looker Dashboard: Use BigQuery as the data source for your Looker Studio dashboard to create visualizations.'
    ],
    links: [
      {
        type: 'video',
        label: 'YouTube Video Tutorial',
        url: 'https://www.youtube.com/watch?v=UXJxcWgxwu0'
      },
      {
        type: 'github',
        label: 'Source Code (GitHub)',
        url: 'https://github.com/vishal-bulbule/cricket-stat-data-engineering-project'
      }
    ]
  },
  {
    id: 'project-3',
    number: 3,
    sourceFile: 'PROJECT 3.pdf',
    title: 'Building an Automated Data Pipeline for Sales Data in Google Cloud',
    summary:
      'Create an event-driven sales analytics pipeline featuring a Python Flask upload portal for CSV/Excel files, automatic ingestion into GCS, serverless Cloud Function processing into BigQuery, and reporting in Looker Studio.',
    techStack: ['Python Flask', 'GCS', 'Cloud Functions', 'BigQuery', 'Looker Studio'],
    categories: ['BigQuery & Looker', 'Video', 'GitHub'],
    pipelineStages: [
      { role: 'Portal', name: 'Python Flask App' },
      { role: 'Upload', name: 'GCS Bucket' },
      { role: 'Trigger', name: 'Cloud Function' },
      { role: 'Warehouse', name: 'BigQuery' },
      { role: 'Report', name: 'Looker Studio' }
    ],
    steps: [
      'Project Overview: Integrate GCP services to create an efficient and automated data pipeline for sales data.',
      'Develop a Web Portal: Use Python Flask to develop a portal for uploading sales data files (CSV, Excel).',
      'Store Files in GCS: Store uploaded files in a Google Cloud Storage (GCS) bucket.',
      'Trigger Cloud Function: Use a Cloud Function to process and load data into BigQuery.',
      'Use Looker Studio: Create insightful dashboards and reports for data visualization using Looker Studio.'
    ],
    links: [
      {
        type: 'video',
        label: 'YouTube Video Tutorial',
        url: 'https://www.youtube.com/watch?v=_CQCOusfGrs'
      },
      {
        type: 'github',
        label: 'Source Code (GitHub)',
        url: 'https://github.com/vishal-bulbule/sales-data-pipeline-project'
      }
    ]
  },
  {
    id: 'project-4',
    number: 4,
    sourceFile: 'PROJECT 4.pdf',
    title: 'Analyzing YouTube Channel Performance with BigQuery and Looker',
    summary:
      'Dive into YouTube channel analytics using BigQuery and Looker to uncover viewership trends, audience engagement, and content performance with step-by-step analytics pipeline setup.',
    techStack: ['BigQuery', 'Looker', 'SQL', 'Analytics'],
    categories: ['BigQuery & Looker', 'Video'],
    pipelineStages: [
      { role: 'Source', name: 'YouTube Analytics' },
      { role: 'Pipeline', name: 'BigQuery Warehouse' },
      { role: 'Insights', name: 'Looker Dashboards' }
    ],
    steps: [
      'Set Up Analytics Pipelines: Learn the step-by-step process of setting up analytics pipelines with BigQuery.',
      'Visualize Data with Looker: Use Looker to visualize and interpret YouTube channel data effectively.',
      'Guidance for Creators and Marketers: Essential guidance for content creators, marketers, and data enthusiasts to unlock the full potential of YouTube channel analytics.'
    ],
    links: [
      {
        type: 'video',
        label: 'YouTube Video Tutorial',
        url: 'https://www.youtube.com/watch?v=tRlJDx5vSFM'
      }
    ]
  },
  {
    id: 'project-5',
    number: 5,
    sourceFile: 'PROJECT 5.pdf',
    title: 'Automating Data Loading from Google Cloud Storage to BigQuery using Cloud Function and Dataflow',
    summary:
      'Streamline serverless data loading from Google Cloud Storage into BigQuery using event-triggered Cloud Functions paired with scalable Dataflow execution.',
    techStack: ['GCS', 'Cloud Functions', 'Dataflow', 'BigQuery'],
    categories: ['Dataflow / Beam', 'BigQuery & Looker', 'Video', 'GitHub'],
    pipelineStages: [
      { role: 'Landing', name: 'Google Cloud Storage' },
      { role: 'Event', name: 'Cloud Function' },
      { role: 'ETL Job', name: 'Cloud Dataflow' },
      { role: 'Target', name: 'BigQuery' }
    ],
    steps: [
      'Step-by-Step Automation: Demonstrates how to automate and orchestrate the data loading process between Google Cloud services.',
      'Seamless Data Transfer: Showcases a streamlined setup for transferring data from GCS to BigQuery.'
    ],
    links: [
      {
        type: 'video',
        label: 'YouTube Video Tutorial',
        url: 'https://www.youtube.com/watch?v=b593huRgXic'
      },
      {
        type: 'github',
        label: 'Source Code (GitHub)',
        url: 'https://github.com/vishal-bulbule/automate-gcs-to-bq'
      }
    ]
  },
  {
    id: 'project-6',
    number: 6,
    sourceFile: 'PROJECT 6.pdf',
    title: 'Building and Orchestrating an ETL Pipeline for Online Food Delivery Industry with Apache Beam & Airflow',
    summary:
      'Design and orchestrate an industry-grade ETL pipeline for online food delivery orders using Apache Beam on Dataflow and Cloud Composer (Apache Airflow) on GCP.',
    techStack: ['Apache Beam', 'Apache Airflow', 'Cloud Composer', 'Dataflow', 'GCP', 'Python'],
    categories: ['Airflow / Composer', 'Dataflow / Beam', 'Article', 'GitHub'],
    pipelineStages: [
      { role: 'Source', name: 'Food Delivery Data' },
      { role: 'Transform', name: 'Apache Beam' },
      { role: 'Execute', name: 'Cloud Dataflow' },
      { role: 'Orchestrate', name: 'Composer / Airflow' }
    ],
    steps: [
      'Read the end-to-end architecture walkthrough on Medium (or Freedium mirror) for the food delivery ETL domain.',
      'Review the Apache Beam transformation script (beam.py) and Composer DAG orchestration code in the GitHub repository.'
    ],
    links: [
      {
        type: 'medium',
        label: 'Medium Article',
        url: 'https://medium.com/google-cloud/%EF%B8%8Fgcp-data-engineering-project-building-and-orchestrating-an-etl-pipeline-for-online-food-delivery-0fc8c532be14'
      },
      {
        type: 'freedium',
        label: 'Freedium Mirror',
        url: 'https://freedium.cfd/https://medium.com/google-cloud/%EF%B8%8Fgcp-data-engineering-project-building-and-orchestrating-an-etl-pipeline-for-online-food-delivery-0fc8c532be14'
      },
      {
        type: 'github',
        label: 'Beam Source Code (GitHub)',
        url: 'https://github.com/janaom/gcp-data-engineering-etl-with-composer-dataflow/blob/main/beam.py'
      }
    ]
  },
  {
    id: 'project-7',
    number: 7,
    sourceFile: 'PROJECT 7.pdf',
    title: 'End-to-End Data Engineering Project using dbt + BigQuery + Cloud Run',
    summary:
      'Implement modern analytics engineering on GCP by combining dbt transformations, BigQuery data warehousing, and containerized serverless orchestration via Cloud Run for an e-commerce pipeline.',
    techStack: ['dbt', 'BigQuery', 'Cloud Run', 'GCP', 'SQL'],
    categories: ['dbt & Cloud Run', 'BigQuery & Looker', 'Article', 'GitHub'],
    pipelineStages: [
      { role: 'Ingest', name: 'E-Commerce Source' },
      { role: 'Runner', name: 'Cloud Run' },
      { role: 'Model', name: 'dbt Core' },
      { role: 'Warehouse', name: 'BigQuery' }
    ],
    steps: [
      'Explore the e-commerce dbt + BigQuery project structure in the GitHub repository.',
      'Follow the Medium / Freedium guide to containerize dbt workflows and deploy scheduled runs on Google Cloud Run.'
    ],
    links: [
      {
        type: 'github',
        label: 'GitHub Repository',
        url: 'https://github.com/claudiocmm/data_engineering_projects/tree/main/GCP/pipeline-ecommerce-bq-dbt'
      },
      {
        type: 'medium',
        label: 'Medium Article',
        url: 'https://medium.com/@claudiofilho22/end-to-end-data-engineering-project-using-dbt-bigquery-cloud-run-eae10e0c7dc3'
      },
      {
        type: 'freedium',
        label: 'Freedium Mirror',
        url: 'https://freedium.cfd/https://medium.com/@claudiofilho22/end-to-end-data-engineering-project-using-dbt-bigquery-cloud-run-eae10e0c7dc3'
      }
    ]
  },
  {
    id: 'project-8',
    number: 8,
    sourceFile: 'PROJECT 8.pdf',
    title: 'Automating Weather Forecast SMS Notifications with Composer/Airflow',
    summary:
      'Schedule weather API ingestion, data processing, and automated SMS notification delivery using Google Cloud Composer and Apache Airflow DAGs.',
    techStack: ['Cloud Composer', 'Apache Airflow', 'Python', 'Weather API', 'GCP'],
    categories: ['Airflow / Composer', 'Article', 'GitHub'],
    pipelineStages: [
      { role: 'Schedule', name: 'Composer / Airflow' },
      { role: 'Fetch', name: 'Weather Forecast API' },
      { role: 'Process', name: 'Python Operator' },
      { role: 'Notify', name: 'SMS Alert' }
    ],
    steps: [
      'Follow the Apache Airflow / Composer workflow guide in the Medium or Freedium article.',
      'Inspect the DAG definitions and notification integration in the accompanying GitHub repository.'
    ],
    links: [
      {
        type: 'medium',
        label: 'Medium Article',
        url: 'https://medium.com/apache-airflow/%EF%B8%8Fgcp-data-engineering-project-automating-weather-forecast-sms-notifications-with-composer-airflow-a667feaee19f'
      },
      {
        type: 'freedium',
        label: 'Freedium Mirror',
        url: 'https://freedium.cfd/https://medium.com/apache-airflow/%EF%B8%8Fgcp-data-engineering-project-automating-weather-forecast-sms-notifications-with-composer-airflow-a667feaee19f'
      },
      {
        type: 'github',
        label: 'GitHub Repository',
        url: 'https://github.com/janaom/gcp-de-project-weather-forecast-sms-with-airflow'
      }
    ]
  },
  {
    id: 'project-9',
    number: 9,
    sourceFile: 'PROJECT 9.pdf',
    title: 'Building an End-to-End Cricket Statistics Pipeline in Google Cloud',
    summary:
      'Written deep-dive walkthrough covering architecture, ingestion, processing, and visualization for an end-to-end Cricket Statistics Pipeline on Google Cloud Platform.',
    techStack: ['GCP', 'Data Pipeline', 'Cloud Storage', 'BigQuery'],
    categories: ['BigQuery & Looker', 'Article'],
    pipelineStages: [
      { role: 'Extract', name: 'Cricket API' },
      { role: 'Stage', name: 'GCP Storage' },
      { role: 'Load', name: 'BigQuery' },
      { role: 'Visualize', name: 'BI Dashboard' }
    ],
    steps: [
      'Read the detailed Google Cloud publication walkthrough on Medium or via Freedium.',
      'Replicate the end-to-end cricket statistics ingestion and analytics architecture in your GCP sandbox.'
    ],
    links: [
      {
        type: 'medium',
        label: 'Medium Article',
        url: 'https://medium.com/google-cloud/building-an-end-to-end-cricket-statistics-pipeline-in-google-cloud-data-engineering-project-8ff0330cd543'
      },
      {
        type: 'freedium',
        label: 'Freedium Mirror',
        url: 'https://freedium.cfd/https://medium.com/google-cloud/building-an-end-to-end-cricket-statistics-pipeline-in-google-cloud-data-engineering-project-8ff0330cd543'
      }
    ]
  },
  {
    id: 'project-10',
    number: 10,
    sourceFile: 'PROJECT 10.pdf',
    title: 'End-to-End Data Engineering Project using Apache Airflow, Postgres and GCP',
    summary:
      'Connect relational Postgres databases with Apache Airflow orchestration and Google Cloud Platform storage/warehouse services in an end-to-end batch data pipeline.',
    techStack: ['Apache Airflow', 'PostgreSQL', 'GCP', 'Python'],
    categories: ['Airflow / Composer', 'Article'],
    pipelineStages: [
      { role: 'Source DB', name: 'PostgreSQL' },
      { role: 'Orchestrate', name: 'Apache Airflow' },
      { role: 'Cloud', name: 'GCP Platform' }
    ],
    steps: [
      'Review the Postgres-to-GCP Airflow DAG architecture in the Medium or Freedium article.',
      'Configure Airflow connections and operators to move and transform Postgres data onto GCP.'
    ],
    links: [
      {
        type: 'medium',
        label: 'Medium Article',
        url: 'https://medium.com/@chibuokejuliet/end-to-end-data-engineering-project-using-apache-airflow-postgres-and-gcp-c385e5b306ef'
      },
      {
        type: 'freedium',
        label: 'Freedium Mirror',
        url: 'https://freedium.cfd/https://medium.com/@chibuokejuliet/end-to-end-data-engineering-project-using-apache-airflow-postgres-and-gcp-c385e5b306ef'
      }
    ]
  },
  {
    id: 'project-11',
    number: 11,
    sourceFile: 'PROJECT 11.pdf',
    title: 'Nebula: Building a Data Engineering Project on Google Cloud (Parts 1 & 2)',
    summary:
      'A two-part comprehensive series walking through the design, infrastructure setup, data ingestion, transformation, and serving layers of the Nebula GCP Data Engineering project.',
    techStack: ['GCP', 'Data Engineering', 'Cloud Pipeline', 'Architecture'],
    categories: ['Article'],
    pipelineStages: [
      { role: 'Part 1', name: 'Foundation & Ingest' },
      { role: 'Part 2', name: 'Transform & Serve' },
      { role: 'Platform', name: 'Google Cloud' }
    ],
    steps: [
      'Part 1: Set up the core Nebula architecture, ingestion pipelines, and Google Cloud foundation.',
      'Part 2: Complete downstream processing, analytics modeling, and pipeline delivery on GCP.'
    ],
    links: [
      {
        type: 'medium',
        label: 'Part 1 — Medium',
        url: 'https://medium.com/@titoamfonseca/nebula-building-a-data-engineering-project-on-google-cloud-a53ec4f04b79'
      },
      {
        type: 'freedium',
        label: 'Part 1 — Freedium',
        url: 'https://freedium.cfd/https://medium.com/@titoamfonseca/nebula-building-a-data-engineering-project-on-google-cloud-a53ec4f04b79'
      },
      {
        type: 'medium',
        label: 'Part 2 — Medium',
        url: 'https://medium.com/@titoamfonseca/nebula-building-a-data-engineering-project-on-google-cloud-part-2-d811bd75747d'
      },
      {
        type: 'freedium',
        label: 'Part 2 — Freedium',
        url: 'https://freedium.cfd/https://medium.com/@titoamfonseca/nebula-building-a-data-engineering-project-on-google-cloud-part-2-d811bd75747d'
      }
    ]
  },
  {
    id: 'project-12',
    number: 12,
    sourceFile: 'PROJECT 12.pdf',
    title: 'First Data Engineering Project: Uber Data Analysis End-to-End Project',
    summary:
      'Classic beginner-to-intermediate GCP Data Engineering blueprint analyzing NYC Uber trip records through dimensional data modeling, cloud storage, orchestration, BigQuery, and BI visualization.',
    techStack: ['GCP', 'Python', 'Data Modeling', 'BigQuery', 'Looker Studio'],
    categories: ['BigQuery & Looker', 'Article'],
    pipelineStages: [
      { role: 'Dataset', name: 'Uber Trip Data' },
      { role: 'Model', name: 'Fact & Dim Tables' },
      { role: 'Warehouse', name: 'BigQuery' },
      { role: 'Visualize', name: 'Analytics BI' }
    ],
    steps: [
      'Study the Uber trip dataset transformation into star-schema fact and dimension tables.',
      'Follow the end-to-end GCP implementation and reporting walkthrough via Medium or Freedium.'
    ],
    links: [
      {
        type: 'medium',
        label: 'Medium Article',
        url: 'https://medium.com/@nishasreedharan/first-data-engineering-project-uber-data-analysis-end-to-end-project-242d1064a301'
      },
      {
        type: 'freedium',
        label: 'Freedium Mirror',
        url: 'https://freedium.cfd/https://medium.com/@nishasreedharan/first-data-engineering-project-uber-data-analysis-end-to-end-project-242d1064a301'
      }
    ]
  },
  {
    id: 'project-13',
    number: 13,
    sourceFile: 'PROJECT 13.pdf',
    title: 'Data Engineering Zoomcamp Final Project: End-to-End Data Pipeline in GCP',
    summary:
      'Production-style capstone implementing an end-to-end batch/analytical pipeline on Google Cloud following Data Engineering Zoomcamp best practices.',
    techStack: ['GCP', 'Data Engineering', 'BigQuery', 'Orchestration', 'IaC'],
    categories: ['BigQuery & Looker', 'Article'],
    pipelineStages: [
      { role: 'Ingest', name: 'Batch Source' },
      { role: 'Lake', name: 'Cloud Storage' },
      { role: 'Warehouse', name: 'BigQuery' },
      { role: 'Serve', name: 'Dashboard' }
    ],
    steps: [
      'Explore the Zoomcamp final project problem statement, GCP infrastructure, and data transformations.',
      'Read the full write-up on Medium or Freedium to structure your own capstone portfolio project.'
    ],
    links: [
      {
        type: 'medium',
        label: 'Medium Article',
        url: 'https://medium.com/@nenamilkov/data-engineering-zoomcamp-final-project-end-to-end-data-pipeline-in-gcp-45d9780c6f21'
      },
      {
        type: 'freedium',
        label: 'Freedium Mirror',
        url: 'https://freedium.cfd/https://medium.com/@nenamilkov/data-engineering-zoomcamp-final-project-end-to-end-data-pipeline-in-gcp-45d9780c6f21'
      }
    ]
  },
  {
    id: 'project-14',
    number: 14,
    sourceFile: 'PROJECT 14.pdf',
    title: 'Capstone Project: Build an End-to-End Data Pipeline using GCP',
    summary:
      'Comprehensive ITVersity capstone blueprint guiding you through building an end-to-end scalable data pipeline on Google Cloud Platform.',
    techStack: ['GCP', 'Data Pipeline', 'BigQuery', 'Cloud Storage'],
    categories: ['BigQuery & Looker', 'Article'],
    pipelineStages: [
      { role: 'Ingest', name: 'Raw Data' },
      { role: 'Process', name: 'GCP Services' },
      { role: 'Deliver', name: 'Analytics Layer' }
    ],
    steps: [
      'Follow the ITVersity GCP capstone architecture and step-by-step build instructions.',
      'Access the full guide via Medium or the Freedium link.'
    ],
    links: [
      {
        type: 'medium',
        label: 'Medium Article',
        url: 'https://medium.com/itversity/capstone-project-build-an-end-to-end-data-pipeline-6f87c49985ff'
      },
      {
        type: 'freedium',
        label: 'Freedium Mirror',
        url: 'https://freedium.cfd/https://medium.com/itversity/capstone-project-build-an-end-to-end-data-pipeline-6f87c49985ff'
      }
    ]
  }
];

export const PRACTICE_DATASETS = [
  {
    name: 'Google Dataset Search',
    category: 'Search & Discovery',
    description: 'Search engine across millions of datasets hosted on repositories worldwide.',
    url: 'https://datasetsearch.research.google.com/'
  },
  {
    name: 'US Census Bureau Developer Datasets',
    category: 'Government & Public',
    description: 'Official demographic, economic, and geographic datasets and APIs.',
    url: 'https://www.census.gov/data/developers/data-sets.html'
  },
  {
    name: 'Kaggle Datasets',
    category: 'Community & Competitions',
    description: 'Thousands of clean and real-world CSV, JSON, and SQLite datasets for practice.',
    url: 'https://www.kaggle.com/datasets'
  },
  {
    name: 'Interview Query — Free Datasets',
    category: 'Curated Lists',
    description: 'Curated free datasets tailored for data science and data engineering projects.',
    url: 'https://www.interviewquery.com/p/free-datasets'
  },
  {
    name: 'CareerFoundry — Where to Find Free Datasets',
    category: 'Curated Lists',
    description: 'Comprehensive guide to top public data repositories for portfolio projects.',
    url: 'https://careerfoundry.com/en/blog/data-analytics/where-to-find-free-datasets/'
  },
  {
    name: 'Dataquest — Free Datasets for Projects',
    category: 'Curated Lists',
    description: 'Hand-picked datasets organized by skill level and analytical use case.',
    url: 'https://www.dataquest.io/blog/free-datasets-for-projects/'
  },
  {
    name: 'Wikipedia — ML Research Datasets List',
    category: 'Research & Academic',
    description: 'Encyclopedic index of benchmark datasets across vision, NLP, and tabular domains.',
    url: 'https://en.wikipedia.org/wiki/List_of_datasets_for_machine-learning_research'
  },
  {
    name: 'CORA Dataset',
    category: 'Research & Academic',
    description: 'Classic citation network graph dataset for graph processing and classification.',
    url: 'https://en.wikipedia.org/wiki/CORA_dataset'
  },
  {
    name: 'Copernicus Marine In-Situ Global Dataset',
    category: 'Domain & Scientific',
    description: 'Global ocean physical temperature and salinity time-series observations.',
    url: 'https://data.marine.copernicus.eu/product/INSITU_GLO_PHY_TS_DISCRETE_MY_013_001/description'
  },
  {
    name: 'Open Energy System Databases',
    category: 'Domain & Scientific',
    description: 'Directory of open-access power grid, energy generation, and consumption datasets.',
    url: 'https://en.wikipedia.org/wiki/Open_energy_system_databases'
  },
  {
    name: 'Logpai Loghub',
    category: 'Logs & Systems',
    description: 'Large collection of system logs from distributed systems, OS, and cloud platforms.',
    url: 'https://github.com/logpai/loghub'
  },
  {
    name: 'COVID-19 Datasets Index',
    category: 'Domain & Scientific',
    description: 'Catalog of global epidemiological, mobility, and public health datasets.',
    url: 'https://en.wikipedia.org/wiki/COVID-19_datasets'
  },
  {
    name: 'LAION Datasets',
    category: 'Research & Academic',
    description: 'Large-scale open multimodal image-text datasets for AI/ML pipelines.',
    url: 'https://en.wikipedia.org/wiki/LAION'
  },
  {
    name: 'BigQuery Public Datasets — Google Search Trends',
    category: 'Cloud Public Datasets',
    description: 'Query live Google Search Trends directly inside Google Cloud BigQuery.',
    url: 'https://console.cloud.google.com/bigquery(cameo:product/bigquery-public-datasets/google-search-trends)?project=golden-rush-376518'
  },
  {
    name: 'Registry of Open Data on AWS',
    category: 'Cloud Public Datasets',
    description: 'Massive cloud-hosted public datasets spanning geospatial, genomics, and climate.',
    url: 'https://registry.opendata.aws/'
  },
  {
    name: 'data.world — Found in the Wild',
    category: 'Community & Competitions',
    description: 'Community-contributed real-world datasets ready for SQL and ETL exploration.',
    url: 'https://data.world/datasets/found-in-the-wild'
  },
  {
    name: 'OpenML',
    category: 'Research & Academic',
    description: 'Open platform sharing standardized machine learning datasets and benchmarks.',
    url: 'https://www.openml.org/'
  },
  {
    name: 'Open Data Stack Exchange',
    category: 'Search & Discovery',
    description: 'Q&A community for locating hard-to-find open datasets and schemas.',
    url: 'https://opendata.stackexchange.com/'
  },
  {
    name: 'Data.gov',
    category: 'Government & Public',
    description: 'U.S. government open data portal with 250,000+ datasets across agencies.',
    url: 'https://data.gov/'
  },
  {
    name: 'Open Data Network',
    category: 'Government & Public',
    description: 'Civic, municipal, finance, and public safety datasets powered by Socrata.',
    url: 'https://www.opendatanetwork.com/'
  },
  {
    name: 'Figshare',
    category: 'Research & Academic',
    description: 'Academic repository where researchers publish raw datasets, figures, and code.',
    url: 'https://figshare.com/'
  },
  {
    name: 'Zenodo',
    category: 'Research & Academic',
    description: 'CERN-hosted open research repository with DOI-backed downloadable datasets.',
    url: 'https://zenodo.org/'
  }
];

export const SITE_SECTIONS = [
  {
    key: 'core-topics',
    route: '#/core-topics',
    folder: 'CORE TOPICS',
    title: 'Core Data Engineering Topics',
    status: 'live',
    countLabel: '10 Subfolders · 47 Guides',
    description:
      'Complete foundational & advanced preparation across SQL, PySpark, Python, System Design (Batch & Streaming), Data Modeling, Data Warehousing, DSA, Git, Linux, and CI/CD.',
    subfolders: [
      'SQL',
      'PYSPARK',
      'PYTHON',
      'DATA MODELING',
      'DATA WAREHOUSING',
      'SYSTEM DESIGN FOR DEs',
      'DSA FOR DATA ENGINEERS',
      'GIT',
      'LINUX',
      'CICD'
    ]
  },
  {
    key: 'gcp',
    route: '#/gcp',
    folder: 'GCP',
    title: 'Google Cloud Platform & Certifications',
    status: 'live',
    countLabel: '9 GCP Services + 3 Certifications',
    description:
      'Deep-dive notes and guides on core GCP data services alongside certification prep tracks for Professional Data Engineer, Associate Cloud Engineer, and Professional Cloud Architect.',
    subfolders: [
      'BIGQUERY',
      'DATAFLOW',
      'DATAPROC',
      'CLOUD COMPOSER',
      'PUBSUB',
      'DATA FUSION',
      'CLOUD FUNCTION',
      'CLOUD BIGTABLE',
      'GOOGLE CLOUD STORAGE',
      'CERTIFICATIONS (PDE / ACE / PDA)'
    ]
  },
  {
    key: 'mini-projects',
    route: '#/mini-projects',
    folder: 'MINI PROJECTS',
    title: 'Mini Projects & Practice Datasets',
    status: 'live',
    countLabel: '14 Projects + 22 Dataset Portals',
    description:
      'Hands-on end-to-end Google Cloud & Data Engineering pipelines covering Data Fusion, Airflow/Composer, Dataflow, Beam, dbt, Cloud Run, BigQuery, and Looker Studio.',
    subfolders: ['PROJECT 1 – PROJECT 14', 'DATASETS to PRACTICE']
  },
  {
    key: 'additional',
    route: '#/additional',
    folder: 'ADDITIONAL',
    title: 'Interviews, Career & Personal Notes',
    status: 'live',
    countLabel: '12 Subfolders · 30 Companies',
    description:
      '30 company interview experiences (Google, Amazon, Uber, Netflix, Flipkart, Goldman Sachs...), personal Spark/Hive/HBase/Scala/Sqoop notes, resumes, LinkedIn, Naukri, roadmap & referral templates.',
    subfolders: [
      '30 INTERVIEW EXPERIENCES',
      'MY PERSONAL NOTES',
      'RESUMEs & TEMPLATES',
      'ROADMAP WITH FREE RESOURCES',
      'BEHAVIORAL INTERVIEW',
      'PRODUCT SENSE INTERVIEW',
      'LINKEDIN & NAUKRI PROFILE',
      'REFERAL TEMPLATE',
      'DATA ENGG. BLOGS & GITHUB REPOS'
    ]
  }
];
