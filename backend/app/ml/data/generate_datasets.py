import os
import random
import pandas as pd
import numpy as np
from faker import Faker

fake = Faker()
Faker.seed(42)
random.seed(42)
np.random.seed(42)

DATA_DIR = os.path.dirname(__file__)


def generate_synthetic_leads(n_samples: int = 500) -> pd.DataFrame:
    """Generate realistic lead records with intentional 15% noise and class imbalance."""
    rows = []
    industries = ["technology", "finance", "healthcare", "saas", "retail", "manufacturing"]
    sources = ["referral", "website", "partner", "event", "outbound"]

    for _ in range(n_samples):
        industry = random.choice(industries)
        source = random.choice(sources)
        is_corporate = random.random() < 0.65
        email = fake.company_email() if is_corporate else fake.free_email()
        interactions = np.random.poisson(lam=1.5)

        # Base conversion probability with planted signal
        prob = 0.05
        if is_corporate:
            prob += 0.15
        if source in ["referral", "partner"]:
            prob += 0.20
        if industry in ["technology", "saas", "finance"]:
            prob += 0.10
        prob += min(interactions * 0.08, 0.25)

        # Deterministic label with ~15% random noise flip
        label = 1 if (random.random() < prob) else 0
        if random.random() < 0.15:
            label = 1 - label  # Inject noise to avoid circularity

        rows.append({
            "first_name": fake.first_name(),
            "last_name": fake.last_name(),
            "email": email,
            "company": fake.company(),
            "industry": industry,
            "source": source,
            "interaction_count": interactions,
            "converted": label,
        })

    df = pd.DataFrame(rows)
    df.to_csv(os.path.join(DATA_DIR, "sample_leads.csv"), index=False)
    return df


def generate_synthetic_customers(n_samples: int = 400) -> pd.DataFrame:
    """Generate customer interaction records with churn label noise and class imbalance."""
    rows = []
    industries = ["technology", "finance", "healthcare", "saas", "retail"]

    for _ in range(n_samples):
        industry = random.choice(industries)
        days_since_last = int(np.random.exponential(scale=20.0))
        interaction_count = max(int(np.random.poisson(lam=6.0)), 1)
        overdue_followups = int(np.random.poisson(lam=0.4))
        won_value = float(np.random.lognormal(mean=8.5, sigma=1.0))

        # Churn probability with natural signal
        prob = 0.05
        if days_since_last > 40:
            prob += 0.35
        if overdue_followups > 1:
            prob += 0.25
        if interaction_count < 3:
            prob += 0.15
        if won_value > 20000:
            prob -= 0.10

        prob = min(max(prob, 0.02), 0.90)
        label = 1 if (random.random() < prob) else 0
        
        # Inject 15% noise
        if random.random() < 0.15:
            label = 1 - label

        rows.append({
            "name": fake.name(),
            "email": fake.company_email(),
            "company": fake.company(),
            "industry": industry,
            "days_since_last_interaction": days_since_last,
            "interaction_count": interaction_count,
            "overdue_followups_count": overdue_followups,
            "total_won_value": round(won_value, 2),
            "churned": label,
        })

    df = pd.DataFrame(rows)
    df.to_csv(os.path.join(DATA_DIR, "sample_customers.csv"), index=False)
    return df


if __name__ == "__main__":
    generate_synthetic_leads()
    generate_synthetic_customers()
    print("Generated sample_leads.csv and sample_customers.csv with 15% noise.")
