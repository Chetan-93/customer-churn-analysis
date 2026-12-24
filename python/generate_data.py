"""Creates a SAMPLE (synthetic) telecom-style customer dataset: data/customers.csv and data/customers.js"""
import random, math, os
random.seed(42)
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'data'); os.makedirs(OUT, exist_ok=True)
pick = lambda o, w: random.choices(o, w)[0]
HEAD = 'customer_id,tenure_months,contract,internet_service,payment_method,tech_support,monthly_charges,support_tickets_6m,late_payments_12m,app_logins_30d,paperless_billing,churned'
lines = [HEAD]
for i in range(1, 3001):
    contract = pick(['Month-to-month', 'One year', 'Two year'], [.55, .21, .24])
    internet = pick(['Fiber optic', 'DSL', 'No internet'], [.42, .34, .24])
    pay = pick(['Electronic check', 'Credit card', 'Bank transfer', 'Mailed check'], [.33, .22, .22, .23])
    tenure = min(72, max(1, int(random.expovariate(1 / {'Month-to-month': 13, 'One year': 30, 'Two year': 44}[contract])) + 1))
    monthly = round(min(120, max(18, random.gauss({'Fiber optic': 72, 'DSL': 52, 'No internet': 24}[internet], 9))), 1)
    tech = 'Yes' if internet != 'No internet' and random.random() < .42 else 'No'
    tickets = min(8, int(random.expovariate(1 / (1.6 if internet == 'Fiber optic' else 1.0))))
    late = pick([0, 1, 2, 3, 4], [.55, .25, .12, .06, .02])
    logins = int(min(40, max(0, random.gauss(14 + tenure / 8, 8))))
    paperless = 'Yes' if random.random() < .6 else 'No'
    z = (-1.0 + {'Month-to-month': 1.3, 'One year': .1, 'Two year': -.9}[contract] + {'Fiber optic': .5, 'DSL': 0, 'No internet': -.6}[internet]
         + (.5 if pay == 'Electronic check' else 0) - (.7 if tech == 'Yes' else 0) - .03 * tenure + .012 * (monthly - 60)
         + .22 * tickets + .3 * late - .04 * logins + (.2 if paperless == 'Yes' else 0))
    churn = int(random.random() < 1 / (1 + math.exp(-z)))
    lines.append(f'C{i:04d},{tenure},{contract},{internet},{pay},{tech},{monthly},{tickets},{late},{logins},{paperless},{churn}')
csv = '\n'.join(lines)
open(os.path.join(OUT, 'customers.csv'), 'w').write(csv + '\n')
open(os.path.join(OUT, 'customers.js'), 'w').write('window.CHURN_CSV=`' + csv + '`;\n')
print('rows:', len(lines) - 1, '| churn rate:', round(sum(int(l.split(',')[-1]) for l in lines[1:]) / (len(lines) - 1) * 100, 1), '%')
