'use strict';
/* Guidance text. Summarised in plain words from public interviews and articles by
   Dr Stacy Sims, plus the supplemental resources pack for ROAR / Next Level.
   It is not quoted from the book and it is not medical advice. */
window.T = window.T || {};

T.PHASES = {
  menstrual: {
    name: 'Menstrual',
    level: 'Low hormone',
    short: 'Go by feel. Lift if you feel good, recover if you feel flat.',
    train: 'Hormones are low, so your body copes well with stress. If you feel strong, this is a fine day to lift. Some people feel flat, heavy or swollen early in the bleed, and for them a recovery or mobility day is the better call.',
    fuel: 'Fuel training as normal and spread protein across your meals.',
    sleep: 'Sleep and recovery markers are usually good in the low-hormone phase. Use them to decide how hard to go.'
  },
  follicular: {
    name: 'Follicular',
    level: 'Low hormone',
    short: 'Your best window for heavy lifting, sprints and bigger training loads.',
    train: 'Sims describes this as the best place for heavy lifting, sprint work and higher training loads. Research she cites found larger strength gains when resistance training was concentrated here.',
    fuel: 'Put carbs around hard sessions. Aim for 25 to 30 g of protein within 30 minutes of finishing, and carbs within 2 hours.',
    sleep: 'Core temperature is lower and sleep tends to be deeper. A good time to push if you are sleeping well.'
  },
  ovulation: {
    name: 'Ovulation',
    level: 'Transition',
    short: 'The last days of high resilience. Good for power work or a strength test.',
    train: 'Stress resilience stays high up to and including ovulation, then shifts. It suits power work, heavy singles or a strength test. After this, expect hard sessions to start feeling a little more costly.',
    fuel: 'Keep carbs around training and protein steady. Hydrate well.',
    sleep: 'Watch sleep as hormones begin to change over the next few days.'
  },
  luteal: {
    name: 'Luteal',
    level: 'High hormone',
    short: 'More steady work, slightly lighter lifting, and more protein and salt.',
    train: 'Sims suggests more steady-state work and slightly lighter lifting, with extra attention to recovery. Keep lifting through the phase, just do not chase personal bests.',
    fuel: 'Protein needs rise (she cites about 12 percent) and about 3 g of leucine per meal helps. Get carbs in around training: for long or hard sessions aim for at least 40 g an hour. Progesterone increases sodium loss, so salt your food and drink well.',
    sleep: 'Core temperature runs about 0.5 degrees C higher, so sleep can be lighter. Sims suggests a cool shower, or a cup of cold tart cherry juice, about an hour before bed.'
  }
};

T.LATE_LUTEAL = 'Late luteal: Sims suggests a deload in the 4 or 5 days before your period if you feel it. Lighter loads, more recovery, and treat it as a pattern to test, not a rule.';

T.READINESS = 'Sims now says to train by readiness more than by the calendar. A normal-looking bleed does not prove you ovulated, and stress, high training load, under-fuelling or travel can all change a cycle. Use phase as a prompt, then check it against your sleep, energy and how the session feels. Tracking energy, sleep and mood for about three full cycles shows your own pattern, and the Trends tab compares them by phase for you.';

T.FUEL_ROWS = [
  ['Night before or morning of a long session', 'Waffles, pasta, whole grain pancakes or bread, oatmeal, quinoa, fish, poultry. Avoid a very high-fat, high-protein meal (over about 35 to 40 g of protein).'],
  ['1 to 3 hours before', 'Banana, grapes, orange, berries, or toast with nut butter. Skip high-fibre foods, apples and grapefruit.'],
  ['Up to 1 hour before', '10 to 15 g of protein about 30 minutes before: unsweetened fat-free yoghurt, almond milk with protein powder, or nut butter and jam on low-fibre bread.'],
  ['During (over 60 minutes)', '30 to 40 g of carbs per hour. Salted new potatoes, sandwich bites, pretzel bites or chews all work.'],
  ['Within 30 minutes after', '25 to 30 g of high-quality protein, such as 25 g whey isolate or 30 g pea protein isolate. Low or no fat helps it digest faster.'],
  ['Within 2 hours after', 'Restock carbs: a sandwich, lean protein with starchy or root veg, or a smoothie with frozen banana, protein and Greek yoghurt.'],
  ['Evening', 'About 20 g of casein protein with a small glass of tart cherry juice, roughly 2 hours before bed.']
];

T.SOURCES = [
  ['Sims: The evolution of menstrual cycle training (2025)', 'https://www.drstacysims.com/newsletters/articles/posts/the-evolution-of-menstrual-cycle-training'],
  ['WHOOP Podcast 212: How to train based on your menstrual cycle', 'https://www.whoop.com/us/en/thelocker/episode-212-how-to-train-based-on-your-menstrual-cycle/'],
  ['TrainingPeaks: Tracking menstrual cycles with Dr Stacy Sims', 'https://www.trainingpeaks.com/blog/the-performance-advantages-of-tracking-menstrual-cycles-with-dr-stacy-sims/'],
  ['Garmin: Using nutrition alongside your cycle (Sims)', 'https://www.garmin.com/en-MY/blog/using-nutrition-alongside-with-your-cycle/'],
  ['ROAR / Next Level supplemental resources (the PDF you supplied)', null]
];
