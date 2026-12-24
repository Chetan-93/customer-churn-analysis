"""Same analysis as the web app, in pandas. Run: python analysis.py"""
import os, pandas as pd
df = pd.read_csv(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'customers.csv'))
print('Customers:', len(df), '| Churn rate: %.1f%%' % (df.churned.mean() * 100))
print('Monthly revenue lost: $%.0f' % df.loc[df.churned == 1, 'monthly_charges'].sum())
for col in ['contract', 'internet_service', 'payment_method', 'tech_support']:
    print('\nChurn rate by', col); print((df.groupby(col).churned.mean() * 100).round(1).sort_values(ascending=False))
df['tenure_bucket'] = pd.cut(df.tenure_months, [0, 6, 12, 24, 48, 72])
print('\nChurn rate by tenure'); print((df.groupby('tenure_bucket', observed=True).churned.mean() * 100).round(1))
try:
    from sklearn.linear_model import LogisticRegression
    from sklearn.model_selection import train_test_split
    from sklearn.metrics import roc_auc_score
    X = pd.get_dummies(df.drop(columns=['customer_id', 'churned', 'tenure_bucket']), drop_first=True)
    Xtr, Xte, ytr, yte = train_test_split(X, df.churned, test_size=.25, random_state=42, stratify=df.churned)
    m = LogisticRegression(max_iter=2000).fit((Xtr - Xtr.mean()) / Xtr.std(), ytr)
    print('\nROC-AUC: %.3f' % roc_auc_score(yte, m.predict_proba((Xte - Xtr.mean()) / Xtr.std())[:, 1]))
except ImportError:
    print('\n(install scikit-learn to also run the model)')
