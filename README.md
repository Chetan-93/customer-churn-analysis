# Customer Churn Analysis - interactive web app

Built by Chetan Kumar. Portfolio: https://chetan-93.github.io/

## What it shows
- **Overview**: churn rate, revenue lost, revenue at risk, and auto-written insights
- **Segments**: churn rate by contract, internet, payment, tenure, tickets and tech support (with filters)
- **Retention curves**: Kaplan-Meier survival by contract type
- **Model**: logistic regression trained in the browser (ROC-AUC, precision, recall, confusion matrix, drivers)
- **At-risk customers**: top customers by churn probability with a suggested action
- **ROI simulator**: test a retention offer before spending money
- **Predict a customer**: change a profile and see the churn probability
- **Method**: data dictionary, SQL and pandas code

## How to open
1. Keep the folder structure as it is.
2. Double-click `index.html` (no server needed), or use VS Code "Live Server".

## Folders
```
index.html        page
css/style.css     styles
js/app.js         analysis, model and charts (no libraries)
data/customers.csv  sample data  |  data/customers.js  same data for the page
python/generate_data.py  builds the sample data
python/analysis.py       same analysis in pandas (pip install pandas scikit-learn)
```

## Important
The data is **synthetic sample data** made by `python/generate_data.py`. It shows the method, not a real company.
To use real data (e.g. the Kaggle "Telco Customer Churn" file), keep the same column names or edit the parser at the top of `js/app.js`.

## Put it on GitHub Pages
Upload the whole folder to a repo (for example `churn-analysis`) and turn on Pages. Link it from your portfolio.
