# MEDBAYES Results Explanation Guide

## The example in the pasted calculation

The example profile is:

- Age group: Child
- Smoker: Yes
- Vaccinated: Yes
- Season: Summer
- BMI: 25 to 29.9
- Family history: Yes
- Symptoms: none recorded

Because no symptoms were recorded, this example shows how the profile facts change the starting probabilities. It does not yet show symptom evidence changing the result.

## How to explain the Naive Bayes result

Naive Bayes starts with each condition's base probability, then multiplies it by the risk-factor multipliers that apply to that condition:

\[
u(D)=P(D)\prod_k m_k(D)
\]

Here, \(u(D)\) is the unnormalized score. A multiplier above 1 raises a condition's score, a multiplier below 1 lowers it, and 1 leaves it unchanged. The scores are then divided by their sum:

\[
P'(D)=\frac{u(D)}{\sum_d u(d)}
\]

For allergic rhinitis, the base probability is 0.080. The example's child, summer, and family-history multipliers are 1.20, 1.20, and 2.20:

\[
0.080\times1.20\times1.20\times2.20=0.25344
\]

This is a score, not yet the final probability. The sum of all conditions' scores is 1.088543, so:

\[
0.25344\div1.088543=0.2328=23.28\%
\]

Unknown symptoms contribute nothing. When a symptom is present, its likelihood \(P(symptom\mid D)\) is multiplied into the score. When absent, the model uses \(1-P(symptom\mid D)\). The scores are normalized again to total 100%.

## How to explain the Bayesian network result

The Bayesian network connects the profile facts to the Disease node, then connects Disease to the symptom nodes:

\[
Profile\ facts\rightarrow Disease\rightarrow Symptoms
\]

For a fully known profile, the network calculates the Disease probability for that combination of facts. It starts from the base condition probability, applies the relevant risk multipliers and any matching joint-interaction multipliers, then normalizes across all conditions. This is the conditional probability table entry \(P(Disease\mid profile)\).

If a profile fact is unknown, the network considers its possible values and weights them by the model's population probabilities. Symptoms are then used as evidence in the same way: present uses \(P(symptom\mid D)\), absent uses its complement, and unknown is skipped.

## Results for this example

For this particular profile, no joint-interaction multiplier applies, and there are no recorded symptoms. The Bayesian network and Naive Bayes therefore produce the same result:

| Condition | Naive Bayes | Bayesian network |
|---|---:|---:|
| No disease / other | 33.99% | 33.99% |
| Allergic rhinitis | 23.28% | 23.28% |
| Common cold | 16.49% | 16.49% |
| Gastroenteritis | 7.94% | 7.94% |
| Migraine | 6.06% | 6.06% |
| Strep throat | 3.44% | 3.44% |
| Bronchitis | 3.12% | 3.12% |
| COVID-19 | 3.06% | 3.06% |
| Influenza | 1.24% | 1.24% |
| Pneumonia | 0.87% | 0.87% |
| Type 2 diabetes | 0.50% | 0.50% |

The methods can differ when a joint interaction applies or when profile facts are unknown, because the Bayesian network sums over unknown states using population weights. Once symptoms are entered, their likelihoods update both methods' profile-adjusted probabilities.

## A short presentation script

> “The model starts with a base probability for each condition. For this patient, it multiplies those values by the relevant profile-factor effects. For example, allergic rhinitis starts at 8%; the child, summer, and family-history multipliers raise its unnormalized score to 0.25344. Dividing by the total score, 1.088543, gives 23.28%. No symptoms were recorded, so these are profile-adjusted starting probabilities. Both methods agree for this example; they can differ when the Bayesian network's risk-factor interactions or unknown-factor averaging matter.”

## Reading the numbers

- **Base probability / prior:** starting probability before this patient's facts or symptoms.
- **Multiplier:** relative adjustment. For example, \(\times2.20\) means the score is multiplied by 2.20; it does not mean a 220% final probability.
- **Unnormalized score:** the condition's weight before the scores are rescaled.
- **Adjusted prior:** normalized probabilities after profile facts.
- **Posterior:** normalized probabilities after profile facts and observed symptoms.
- **Unknown:** missing information, not the same as an absent symptom.
