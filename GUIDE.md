# MediBayes User Guide
## Complete Guide for Understanding and Presenting the Project

---

## Table of Contents
1. [Project Overview](#project-overview)
2. [Getting Started](#getting-started)
3. [The Diagnosis Workflow](#the-diagnosis-workflow)
4. [Understanding the Two Methods](#understanding-the-two-methods)
5. [Reading and Interpreting Results](#reading-and-interpreting-results)
6. [Exploring the Model](#exploring-the-model)
7. [Advanced Features](#advanced-features)
8. [Presenting to Your Teacher](#presenting-to-your-teacher)

---

## Project Overview

**MediBayes** is a medical decision-support application that uses Bayesian statistics to rank 10 common medical conditions based on patient symptoms and risk factors.

### Key Features:
- **Two inference methods**: Naive Bayes and Bayesian Network
- **21 symptoms** organized by body system
- **6 risk factors** (age, smoking status, vaccination, season, BMI, family history)
- **11 possible conditions** (10 diseases + "other")
- **Real-time probability calculations** shown as you input data
- **Full mathematical transparency** - every calculation is explained

### The Goal:
Given a patient's profile and symptoms, calculate the probability of each disease and rank them from most to least likely.

---

## Getting Started

### 1. Welcome Screen
When you first open the application, you see:

```
MediBayes · Clinical Blueprint

PROJECT MAKERS
Mourad, Mostafa, Saber and Moumen Mesbah

Group 1 AI
Supervised by Professor Radouane Baghiani

[Enter Button]
Continuing automatically...
```

**What happens**: This welcome screen appears once per browser session. Click "Enter" or wait 9 seconds to proceed to the main application.

### 2. Home Page
After entering, you'll see:
- An animated 3D body model (on desktop) or SVG fallback (on mobile)
- Clickable body regions that filter symptoms by system
- Navigation menu at the top

---

## The Diagnosis Workflow

### STEP 1: Who is the Patient? (Profile)

**Purpose**: Enter background information that affects disease probabilities BEFORE considering symptoms.

#### Risk Factors Explained:

**1. Age Group**
- **Child** (0-17 years): Lower risk for age-related conditions like diabetes
- **Adult** (18-64 years): Balanced risk across all conditions
- **Older** (65+ years): Higher risk for pneumonia and type 2 diabetes

💡 **What it does**: Multiplies the starting probability (prior) for each disease. For example, selecting "Older" increases pneumonia likelihood by ~2.5x.

**2. Smoker**
- **Yes**: Significantly increases respiratory condition risk
- **No**: Standard risk
- **Not sure**: Factor is ignored in calculations

💡 **What it does**: Smokers have 2-3x higher risk for bronchitis and pneumonia.

**3. Vaccinated (Flu/COVID-19)**
- **Yes**: Reduces flu and COVID-19 probability by ~60-70%
- **No**: Standard risk

💡 **What it does**: Vaccination dramatically reduces likelihood of these specific diseases.

**4. Season**
- **Winter**: Peak season for flu and respiratory infections (2-3x higher)
- **Spring**: Higher allergy prevalence (2x for allergic rhinitis)
- **Summer**: Lower respiratory infection rates
- **Autumn**: Transitional period

💡 **What it does**: Seasonal patterns strongly affect respiratory illnesses.

**5. BMI Category**
- **Healthy**: Standard metabolic risk
- **Overweight**: Slightly elevated diabetes risk (~1.5x)
- **Obese**: Significantly higher diabetes risk (~2.5x)

💡 **What it does**: Body weight is a major risk factor for type 2 diabetes.

**6. Family History (Diabetes/Migraine)**
- **Yes**: Increases hereditary condition risk
- **No**: Standard risk

💡 **What it does**: Genetics play a role in diabetes and migraine susceptibility.

#### Live Result Panel (Right Side)

As you select risk factors, you'll see the **Live Result** panel update in real-time:

```
Live result
0 answered · 21 unknown

[Method Toggle: Naive Bayes / Bayesian Network]

No symptoms yet, so these are the profile-adjusted priors.

1  Influenza           10.5%  [████████░░]
2  Common cold          9.8%  [████████░░]
3  Other                9.2%  [████████░░]
...

Visual Comparison
─────────────────
      Influenza  ████████████ 10.5%  ●
    Common cold  ███████████ 9.8%    ●
...

Confidence gap: 0.7 pts
```

**Understanding this display**:
- **Answered**: Number of symptoms you've marked as Present or Absent
- **Unknown**: Symptoms you haven't evaluated yet
- **Bars**: Visual representation of probability (longer = higher chance)
- **Confidence gap**: Difference between 1st and 2nd place

---

### STEP 2: What Symptoms Are Present?

**Purpose**: Enter observed symptoms to refine the diagnosis.

#### How Symptoms Work:

Each symptom has three states:
- **Present** ✓ - Patient has this symptom
- **Absent** ✗ - Patient definitely does NOT have this symptom  
- **Unknown** ? - Not evaluated / not sure

#### Body Systems Organization:

**General (3 symptoms)**
- Fever, Fatigue, Muscle aches

**Nose & Throat (4 symptoms)**
- Sore throat, Runny nose, Sneezing, Loss of smell

**Lungs & Chest (4 symptoms)**
- Cough, Dry cough, Shortness of breath, Chest pain

**Head & Eyes (3 symptoms)**
- Headache, Itchy eyes, Blurred vision, Light sensitivity

**Digestive (4 symptoms)**
- Nausea, Vomiting, Diarrhea, Abdominal pain

**Metabolic (2 symptoms)**
- Excessive thirst, Frequent urination

#### Using the Body Region Filter:

Click on a body region in the 3D model (or list) to show only relevant symptoms. This helps you focus on specific areas.

#### As You Add Symptoms:

The Live Result panel updates with each change:

```
Live result
5 answered · 16 unknown

1  Influenza           67.3%  [███████████████████]
2  Common cold         18.4%  [█████░░░░░░░░░░░]
3  COVID-19            8.1%   [██░░░░░░░░░░░░░░]
...
```

**What's happening**:
- Each "Present" symptom multiplies the probability by P(symptom|disease)
- Each "Absent" symptom multiplies by (1 - P(symptom|disease))
- "Unknown" symptoms are skipped
- All probabilities are normalized to sum to 100%

---

### STEP 3: Review Results

**Purpose**: See the final diagnosis with full details and explanations.

#### Top Section: Results Dashboard

**Ranked Bars**
Shows all 11 conditions ranked by probability:
```
1  Influenza           67.3%  [████████████████████]
2  Common cold         18.4%  [█████░░░░░░]
3  COVID-19            8.1%   [██░░░░░░░░]
4  Allergic rhinitis   3.2%   [█░░░░░░░░░]
...
```

**Donut Chart**
Visual pie chart showing the probability distribution with:
- Each disease in its unique color
- Percentage label for top conditions
- Interactive hover to see details

**Risk Assessment**
Color-coded risk level:
- 🔴 **Strong match** (≥70%): High confidence
- 🟡 **Possible match** (40-69%): Moderate confidence
- 🟢 **Weak match** (<40%): Low confidence

#### How the Result Changed

Line chart showing how probabilities evolved as you added symptoms:

```
Step 0: Initial priors (profile only)
Step 1: After fever = Present
Step 2: After cough = Present
Step 3: After fatigue = Present
...
```

**How to read it**:
- X-axis: Each step in your symptom entry
- Y-axis: Probability (0-100%)
- Lines: Each disease's probability over time
- Watch how the leader changes as evidence accumulates

#### Why This Result?

**Symptom Contributions**
Shows which symptoms had the biggest impact:

```
For Influenza (67.3%):

Increased probability:
✓ Fever            +35.2 log-odds
✓ Muscle aches     +28.7 log-odds
✓ Fatigue          +18.3 log-odds

Decreased probability:
✗ Runny nose       -12.4 log-odds
✗ Sneezing         -8.1 log-odds
```

**Understanding log-odds**:
- Positive = increases disease probability
- Negative = decreases disease probability
- Larger magnitude = stronger effect

#### Best Next Question

The system suggests which symptom to ask about next:

```
Best next symptom to ask: Dry cough
Expected information gain: 0.42 bits

Why this helps:
Knowing whether the patient has a dry cough would most effectively 
narrow down between influenza (less common) and COVID-19 (more common).
```

**Information gain**: Measures how much uncertainty this question would remove. Higher = more useful question.

#### Decision Support

Clinical recommendation based on probability:

```
Recommendation: Further evaluation needed

The patient shows a strong probability (67.3%) for influenza.
Consider:
- Clinical examination
- Rapid flu test
- Monitor symptoms for 24-48 hours
```

---

## Understanding the Two Methods

### Method Comparison Panel

Side-by-side comparison showing both methods:

```
Naive Bayes              Bayesian Network
─────────────            ─────────────
Influenza    67.3%       Influenza    68.1%
Common cold  18.4%       Common cold  17.9%
COVID-19      8.1%       COVID-19      8.3%
```

**Key differences**:
- Usually very similar results
- Can differ when risk factors interact
- Bayesian Network considers joint effects

### 1. Naive Bayes Method

#### How It Works:

**Step 1**: Start with prior probabilities
```
P(Flu) = 10%
P(Cold) = 15%
...
```

**Step 2**: Multiply by risk factor adjustments
```
P(Flu | Age=Older) = P(Flu) × 1.2 = 12%
P(Flu | Vaccinated=Yes) = 12% × 0.3 = 3.6%
```

**Step 3**: Multiply by symptom likelihoods
```
P(Fever | Flu) = 0.85  → multiply by 0.85
P(Cough | Flu) = 0.70  → multiply by 0.70
Result: 3.6% × 0.85 × 0.70 = 2.14%
```

**Step 4**: Normalize (all probabilities sum to 100%)

#### Key Assumptions:
- **Independence**: Symptoms are independent given the disease
- **Simple**: Each factor affects probability independently
- **Fast**: Easy to calculate

#### When It Works Best:
- Risk factors don't interact strongly
- All risk factors are known
- Need quick, interpretable results

### 2. Bayesian Network Method

#### How It Works:

The network structure:
```
Risk Factors → Disease → Symptoms
(Age, Smoker, etc.) → (Flu, Cold, etc.) → (Fever, Cough, etc.)
```

**Step 1**: Build Conditional Probability Table (CPT)
```
P(Disease | Age, Smoker, Vaccinated, Season, BMI, Family)

For every combination of risk factors (up to 288 combinations):
- Calculate joint probability
- Include interaction effects
```

**Step 2**: Enumerate over unknown risk factors
```
If "Smoker" is unknown:
Sum P(Disease | Smoker=Yes) × P(Smoker=Yes) +
    P(Disease | Smoker=No) × P(Smoker=No)
```

**Step 3**: Multiply by symptom likelihoods (same as Naive Bayes)

**Step 4**: Normalize

#### Key Features:
- **Joint Effects**: Captures interactions (e.g., older smokers)
- **Uncertainty**: Properly handles unknown risk factors by summing them out
- **Complex**: More computationally intensive

#### When It Works Better:
- Risk factors interact (e.g., age + smoking)
- Some risk factors are unknown
- Need more accurate modeling

### Interaction Examples:

```
Interaction: Older + Smoker for Pneumonia
- Older alone: 2.5× multiplier
- Smoker alone: 2.0× multiplier
- Both together: 6.0× multiplier (not just 2.5 × 2.0 = 5.0)
```

The Bayesian Network captures this synergy; Naive Bayes does not.

---

## Reading and Interpreting Results

### Mathematical Breakdown

Click "Show math" to see the full calculation:

#### Step 1: Prior Probabilities
```
Disease          Prior    
─────────────────────────
Influenza        10.0%    
Common cold      15.0%    
COVID-19         8.0%     
...
```
These are base rates in the population.

#### Step 2: Risk Factor Adjustments
```
Disease          Prior    Age      Vaccinated  Adjusted Prior
────────────────────────────────────────────────────────────
Influenza        10.0%    ×1.2     ×0.3        3.6%
Common cold      15.0%    ×1.0     ×1.0        15.0%
COVID-19         8.0%     ×1.1     ×0.4        3.5%
```

#### Step 3: Symptom Likelihoods
```
For Influenza:
Symptom          Likelihood    Evidence    Contribution
────────────────────────────────────────────────────────
Fever            85%          Present     ×0.85
Cough            70%          Present     ×0.70
Fatigue          80%          Present     ×0.80
Runny nose       60%          Absent      ×(1-0.60) = ×0.40
Sneezing         40%          Absent      ×(1-0.40) = ×0.60

Running product: 3.6% × 0.85 × 0.70 × 0.80 × 0.40 × 0.60 = 0.408%
```

#### Step 4: Unnormalized Scores
```
Disease             Score (unnormalized)
──────────────────────────────────────
Influenza           0.408%
Common cold         0.195%
COVID-19            0.052%
...
Total:              0.606%
```

#### Step 5: Normalization
```
Disease             Final Probability
──────────────────────────────────────
Influenza           0.408 / 0.606 = 67.3%
Common cold         0.195 / 0.606 = 32.2%
COVID-19            0.052 / 0.606 = 8.6%
```

### Export Options

You can export results as:
- **PNG Image**: Visual snapshot of the results
- **PDF Report**: Full report with all details
- **JSON**: Raw data for further analysis
- **Markdown**: Text format with calculations

---

## Exploring the Model

### Model Page (`/model`)

#### Heatmap: P(Symptom | Disease)

Shows the likelihood of each symptom for each disease:

```
                Fever  Cough  Fatigue  Headache ...
Influenza       85%    70%    80%      65%
Common cold     45%    75%    60%      50%
COVID-19        88%    80%    75%      55%
...
```

**How to read**:
- **High values** (dark blue): Symptom is very common for this disease
- **Low values** (white): Symptom is rare for this disease
- **Click cells** to see exact values and sources

**Example**: 
- Fever is very common (85%) in influenza
- Fever is less common (45%) in common cold
- This is why "Fever = Present" increases flu probability

#### Network Graph

Interactive visualization of the Bayesian Network:

```
         Age ──┐
      Smoker ──┤
   Vaccinated ──┤
      Season ──┤──→ Disease ──→ Symptoms
         BMI ──┤       ↓
      Family ──┘       ↓
                     [Fever]
                     [Cough]
                     [...]
```

**Features**:
- Click nodes to see probability tables
- Hover over edges to see relationships
- Color-coded by probability

---

## Advanced Features

### Sensitivity Analysis (`/sensitivity`)

**Purpose**: See how changing probabilities affects the results.

**Sliders**:
- Adjust prior probabilities for each disease
- Adjust one likelihood (symptom|disease) value
- See live updates to posterior probabilities

**Chart**: Shows how posterior changes as you sweep a parameter.

**Use case**: 
"What if influenza is actually twice as common? How would that change the diagnosis?"

### Test Patients (`/patients`)

Three pre-loaded cases to explore:

**1. Mild Case (Ambiguous)**
- Few symptoms
- Multiple possible diagnoses
- Demonstrates uncertainty

**2. Classic Case (Clear)**
- Textbook symptoms
- One clear leader
- High confidence

**3. Atypical Case (Complex)**
- Mixed symptoms
- Competing diagnoses
- Shows method differences

**Compare**: See results from both methods side-by-side.

### Methods Page (`/methods`)

Detailed explanation of both algorithms with:
- Animated formulas
- Step-by-step examples
- Real calculations
- Academic sources

---

## Presenting to Your Teacher

### Suggested Presentation Flow:

#### 1. Introduction (2-3 minutes)
"MediBayes is a Bayesian decision support system that ranks medical conditions based on symptoms and risk factors. It demonstrates two classical inference methods: Naive Bayes and Bayesian Networks."

**Show**: Welcome screen → Home page

#### 2. Problem Statement (2 minutes)
"Given a patient's profile and symptoms, calculate P(Disease | Evidence) for 11 conditions."

**Show**: Model page (heatmap) to explain the data

#### 3. Live Demonstration (5-7 minutes)

**Step A**: Profile Entry
- Select "Older adult"
- Point out the feedback message
- Show live result updating
- Explain: "Risk factors adjust prior probabilities"

**Step B**: Symptom Entry
- Add: Fever (Present)
- Show probability jump for flu
- Add: Dry cough (Present)
- Show COVID-19 rising
- Add: Muscle aches (Present)
- Show flu becoming dominant

**Step C**: Results
- Review ranked list
- Explain the donut chart
- Show "How result changed" graph
- Display "Why this result" section

#### 4. Comparing Methods (3 minutes)

**Show**: Method comparison panel

"In most cases, both methods agree because:
- Symptoms are independent given disease
- Risk factors don't strongly interact

But the Bayesian Network is more accurate when:
- Risk factors have joint effects
- Some factors are unknown"

**Demonstrate**: 
- Set age to "unknown"
- Show slight difference in results
- Explain: "BN sums out uncertainty properly"

#### 5. Mathematical Transparency (3 minutes)

**Show**: Math breakdown panel

"Every calculation is visible:
- Step 1: Priors
- Step 2: Risk adjustments
- Step 3: Likelihood multiplication
- Step 4: Normalization"

Walk through one disease calculation.

#### 6. Advanced Features (2 minutes)

**Show**: 
- Sensitivity analysis: "What if parameters change?"
- Test patients: "Pre-loaded realistic cases"
- Network graph: "Visual model structure"

#### 7. Technical Details (2 minutes)

"Built with:
- Next.js 16 / React 19
- TypeScript for type safety
- Pure client-side inference (no backend)
- 24 unit tests covering all logic
- Zod validation for data integrity"

#### 8. Conclusion & Q&A (2-3 minutes)

"MediBayes demonstrates:
✓ Practical Bayesian inference
✓ Two classical algorithms
✓ Real medical reasoning
✓ Full mathematical transparency
✓ Modern web technology"

### Key Points to Emphasize:

1. **Educational Focus**: This is a teaching tool, not a real diagnostic system
2. **Mathematical Rigor**: Every number is traceable to its source
3. **Two Methods**: Compare classical approaches
4. **Transparency**: Full visibility into calculations
5. **User Experience**: Clean, intuitive interface

### Questions Your Teacher Might Ask:

**Q: "Why these two methods specifically?"**
A: "Naive Bayes is the simplest Bayesian classifier - easy to understand and implement. Bayesian Networks extend this by modeling dependencies. Together they show progression from simple to complex."

**Q: "Where does the medical data come from?"**
A: "From CDC, WHO, and medical society guidelines. Each value is documented with a source. Some values are estimates where published data is unavailable."

**Q: "What if symptoms aren't independent?"**
A: "That's a limitation of Naive Bayes. In reality, some symptoms correlate (e.g., cough and shortness of breath). Bayesian Networks partially address this through the network structure."

**Q: "How do you handle uncertainty?"**
A: "Three-state symptoms (Present/Absent/Unknown). Unknown factors are skipped (Naive Bayes) or marginalized (Bayesian Network)."

**Q: "What about rare diseases?"**
A: "The 'other' category captures everything else. In a real system, you'd expand the model or add a threshold for 'consider other diagnoses'."

**Q: "How accurate is this?"**
A: "It's a simplified model for education. Real diagnostic systems use more diseases, more symptoms, lab tests, imaging, etc. But the core math is the same."

### Demo Tips:

✓ **Practice** the demo flow 2-3 times beforehand
✓ **Prepare** a "classic flu" case that shows clear results
✓ **Have** a backup case if something goes wrong
✓ **Clear** browser session before demo for fresh welcome screen
✓ **Open** relevant pages in tabs beforehand
✓ **Zoom** browser to 110-125% for visibility
✓ **Speak** to the math, not just the UI

---

## Troubleshooting

### Common Issues:

**Issue**: "Numbers don't add to 100%"
- They do after normalization (Step 5)
- Before normalization, they're unnormalized scores

**Issue**: "Why is 'Other' always low?"
- It has equal prior and no specific symptoms
- Real diseases have characteristic patterns
- This is by design

**Issue**: "Methods give different results"
- Usually they're very close (within 1-2%)
- Large differences indicate strong interactions
- Both are "correct" under their assumptions

**Issue**: "Confidence gap is small"
- This means multiple diagnoses are plausible
- Real medical uncertainty
- Exactly what the system should show

---

## Summary

**MediBayes teaches**:
1. Bayesian probability theory
2. Medical diagnostic reasoning  
3. Algorithm comparison
4. Mathematical transparency
5. Web application development

**The core insight**: 
Diagnosis is **inverse probability** - we observe effects (symptoms) and infer causes (diseases) using Bayes' theorem:

```
P(Disease | Symptoms) = P(Symptoms | Disease) × P(Disease) / P(Symptoms)
                        ↑                        ↑           ↑
                     likelihood                prior      evidence
```

Everything else is implementation detail.

---

## Additional Resources

- **Source Code**: Check `/src/lib/inference` for core algorithms
- **Tests**: See `/src/lib/inference/*.test.ts` for verification
- **Model Data**: Review `/src/data/model.json` for all probabilities
- **Academic**: Read `/methods` page for detailed explanations

**Good luck with your presentation!** 🎓

---

*Document created for MediBayes v1.0*  
*Group 1 AI: Mourad, Mostafa, Saber, and Moumen Mesbah*  
*Supervised by Professor Radouane Baghiani*
