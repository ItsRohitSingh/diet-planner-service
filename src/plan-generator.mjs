/**
 * Diet Planner Service Local Plan Engine
 * Generates culturally authentic, macro-balanced 7-day Indian diet plans
 * matching the exact DietPlanResponse TypeScript contract.
 *
 * Used automatically when GEMINI_API_KEY is not configured or as a reliable
 * fallback if the upstream AI call fails.
 */

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  athlete: 1.9,
};

const GOAL_CONFIG = {
  fat_loss: { factor: 0.82, p: 0.32, c: 0.4, f: 0.28, label: 'Fat Loss' },
  muscle_gain: { factor: 1.12, p: 0.28, c: 0.48, f: 0.24, label: 'Lean Bulk' },
  recomposition: { factor: 0.95, p: 0.34, c: 0.4, f: 0.26, label: 'Body Recomposition' },
  maintenance: { factor: 1.0, p: 0.25, c: 0.5, f: 0.25, label: 'Maintenance' },
};

const REGION_META = {
  north: { label: 'North India', staple: 'Phulka & Basmati Rice' },
  south: { label: 'South India', staple: 'Idli/Dosa & Sona Masoori' },
  west: { label: 'West India', staple: 'Bhakri, Poha & Thepla' },
  east: { label: 'East India', staple: 'Parboiled Rice & Chhena' },
};

const DIET_LABEL = {
  veg: 'Pure Vegetarian',
  eggetarian: 'Eggetarian',
  jain: 'Jain (No Root Veg)',
  non_veg: 'Non-Vegetarian',
  vegan: 'Vegan',
};

/**
 * Each dish template uses base values for ~1800 kcal target scaling.
 * Tags:
 *  - regions: which regions prefer it (all = universal)
 *  - diets: allowed dietary preferences
 *  - quick: true if <= 15-20 min prep
 *  - allergens: ['dairy', 'soy', 'gluten', 'peanuts', 'mushroom', 'nuts']
 *  - ingredients: used to auto-aggregate the Blinkit grocery list
 */
const DISH_BANK = [
  // ================= BREAKFAST =================
  {
    type: 'Breakfast',
    regions: ['north', 'west'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg'],
    quick: true,
    allergens: ['dairy'],
    proteinTag: 'paneer',
    dishName: 'Paneer Bhurji & Multigrain Toast',
    portionHousehold: '1 katori paneer bhurji + 2 toasted multigrain slices',
    portionGrams: '120g low-fat paneer + 70g bread + 1 tsp ghee',
    macros: { calories: 420, protein: 28, carbs: 36, fats: 18 },
    recipeNotes: [
      'Crumble 120g fresh low-fat paneer lightly with your fingers.',
      'Heat 1 tsp ghee; temper jeera, green chilli, and finely chopped tomato (skip onion/garlic for Jain).',
      'Fold in turmeric, coriander powder, and kasuri methi; toss paneer for 3 minutes until soft.',
      'Finish with fresh dhaniya and lime juice; serve alongside crisp multigrain toast.',
    ],
    ingredients: [
      { category: 'Dairy & Protein', name: 'Low-Fat Fresh Paneer', quantity: '120g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Tomatoes & Coriander (Dhaniya)', quantity: '150g' },
      { category: 'Dals, Grains & Atta', name: 'Multigrain Bread', quantity: '2 slices' },
    ],
  },
  {
    type: 'Breakfast',
    regions: ['north', 'west', 'east'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: true,
    allergens: [],
    proteinTag: 'dal_sprouts',
    dishName: 'Moong Dal & Spinach Besan Cheela',
    portionHousehold: '2 medium cheelas + 2 tbsp mint-coriander chutney',
    portionGrams: '65g besan & moong batter + 40g palak + 1 tsp oil',
    macros: { calories: 340, protein: 19, carbs: 42, fats: 10 },
    recipeNotes: [
      'Whisk besan, soaked moong paste, finely chopped palak, ajwain, haldi, and pink salt with water into a pourable batter.',
      'Lightly grease a heated cast-iron tawa with 1 tsp cold-pressed oil or ghee.',
      'Spread 2 thin cheelas; cook 2–3 minutes per side until golden and crisp at the edges.',
      'Pair with spicy green mint-coriander chutney (add roasted chana for extra thickness).',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Besan (Gram Flour)', quantity: '65g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Fresh Spinach (Palak)', quantity: '100g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Mint & Coriander Bunch', quantity: '1 bunch' },
    ],
  },
  {
    type: 'Breakfast',
    regions: ['south'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: true,
    allergens: [],
    proteinTag: 'dal_sprouts',
    dishName: 'Steamed Idli with Drumstick Sambar',
    portionHousehold: '3 medium idlis + 1.5 katori hot sambar + 1 tbsp chutney',
    portionGrams: '180g idli + 220ml sambar + 20g coconut chutney',
    macros: { calories: 380, protein: 14, carbs: 64, fats: 7 },
    recipeNotes: [
      'Steam fermented rice-urad idli batter in greased moulds for 10–12 minutes until a toothpick comes out clean.',
      'Simmer cooked toor dal with drumstick, tomato, tamarind water, and sambar powder.',
      'Temper mustard seeds, curry leaves, dry red chilli, and hing in 1 tsp gingelly oil.',
      'Serve piping hot idlis soaked lightly in sambar with fresh coconut chutney on the side.',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Idli/Dosa Batter (Fermented)', quantity: '200g' },
      { category: 'Dals, Grains & Atta', name: 'Toor Dal (Split Pigeon Pea)', quantity: '60g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Drumstick & Curry Leaves', quantity: '100g' },
    ],
  },
  {
    type: 'Breakfast',
    regions: ['south'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: true,
    allergens: [],
    proteinTag: 'dal_sprouts',
    dishName: 'Green Moong Pesarattu Dosa',
    portionHousehold: '2 crisp pesarattu + 2 tbsp coriander-tomato chutney',
    portionGrams: '100g whole green moong (soaked) + 2 tsp oil',
    macros: { calories: 390, protein: 22, carbs: 50, fats: 11 },
    recipeNotes: [
      'Blend soaked whole green moong dal with jeera, green chilli, and a pinch of salt to a smooth batter.',
      'Spread thinly onto a hot cast-iron dosa tawa like a crepe.',
      'Drizzle 1 tsp oil around the edges; fold when golden crisp.',
      'Serve hot with tangy tomato or roasted chana chutney.',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Whole Green Moong Dal', quantity: '100g' },
      { category: 'Masalas & Pantry Staples', name: 'Cumin Seeds (Jeera)', quantity: '10g' },
    ],
  },
  {
    type: 'Breakfast',
    regions: ['south'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg'],
    quick: false,
    allergens: ['dairy'],
    proteinTag: 'curd_greek',
    dishName: 'Ragi Dosa & Hung Curd Chutney',
    portionHousehold: '2 ragi dosas + 1/2 katori thick curd + podi sprinkle',
    portionGrams: '70g ragi flour + 100g dahi + 1 tsp ghee',
    macros: { calories: 360, protein: 14, carbs: 54, fats: 10 },
    recipeNotes: [
      'Mix ragi flour, rice flour (2 tbsp), finely chopped green chilli, jeera, and buttermilk into a lacy batter.',
      'Pour gently on a hot greased tawa and cook uncovered until crisp.',
      'Dust with 1 tsp idli podi and serve with chilled hung curd.',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Ragi (Finger Millet) Flour', quantity: '70g' },
      { category: 'Dairy & Protein', name: 'Thick Fresh Curd (Dahi)', quantity: '100g' },
    ],
  },
  {
    type: 'Breakfast',
    regions: ['west'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: true,
    allergens: ['peanuts'],
    proteinTag: 'dal_sprouts',
    dishName: 'Kanda-Free High-Protein Sprouts Poha',
    portionHousehold: '1.5 katori poha + 1/2 katori steamed moong sprouts',
    portionGrams: '60g thick poha + 60g sprouts + 1 tbsp roasted peanuts',
    macros: { calories: 395, protein: 16, carbs: 56, fats: 12 },
    recipeNotes: [
      'Rinse thick poha twice and drain; toss gently with turmeric, rock salt, and a pinch of jaggery.',
      'Temper mustard seeds, curry leaves, green chilli, and peanuts in 1.5 tsp oil.',
      'Fold in steamed moong sprouts and softened poha; steam covered for 2 minutes.',
      'Finish generously with fresh coriander, grated coconut, and lemon juice.',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Thick Flattened Rice (Poha)', quantity: '60g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Moong Sprouts', quantity: '60g' },
      { category: 'Masalas & Pantry Staples', name: 'Raw Peanuts', quantity: '15g' },
    ],
  },
  {
    type: 'Breakfast',
    regions: ['west'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg'],
    quick: true,
    allergens: ['dairy', 'gluten'],
    proteinTag: 'curd_greek',
    dishName: 'Methi Thepla with Masala Chaas & Curd',
    portionHousehold: '2 medium methi theplas + 1 katori low-fat curd + 1 glass chaas',
    portionGrams: '65g whole wheat atta + 40g methi + 150g dahi',
    macros: { calories: 410, protein: 17, carbs: 54, fats: 14 },
    recipeNotes: [
      'Knead whole wheat atta with finely chopped methi leaves, 2 tbsp curd, haldi, red chilli powder, and ajwain.',
      'Roll into thin circles and cook on a hot tawa with 1 tsp ghee per thepla.',
      'Serve warm with thick chilled dahi and roasted jeera chaas.',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Chakki Whole Wheat Atta', quantity: '65g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Fresh Fenugreek (Methi)', quantity: '60g' },
      { category: 'Dairy & Protein', name: 'Low-Fat Curd (Dahi)', quantity: '150g' },
    ],
  },
  {
    type: 'Breakfast',
    regions: ['west'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: false,
    allergens: [],
    proteinTag: 'dal_sprouts',
    dishName: 'Steamed Khaman Dhokla & Sprouts Salad',
    portionHousehold: '4 spongy dhokla pieces + 1 katori steamed sprouts chaat',
    portionGrams: '70g besan + 70g moong sprouts + 1 tsp oil tadka',
    macros: { calories: 365, protein: 18, carbs: 52, fats: 9 },
    recipeNotes: [
      'Whisk besan, lemon juice, turmeric, salt, and water; fold in fruit salt right before steaming.',
      'Steam 12–14 minutes until fluffy and spongy; cut into even squares.',
      'Pour sizzling mustard-curry leaf-green chilli tadka over top and pair with lemon-tossed sprouts.',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Besan (Gram Flour)', quantity: '70g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Moong Sprouts', quantity: '70g' },
    ],
  },
  {
    type: 'Breakfast',
    regions: ['east'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg'],
    quick: true,
    allergens: ['dairy'],
    proteinTag: 'paneer',
    dishName: 'Bengali Chhena Bhurji & Toasted Bread',
    portionHousehold: '1 katori spiced chhena + 2 multigrain slices',
    portionGrams: '125g homemade chhena + 65g bread + 1 tsp mustard oil',
    macros: { calories: 405, protein: 26, carbs: 35, fats: 17 },
    recipeNotes: [
      'Use freshly strained chhena (curdled toned milk) squeezed lightly so it stays moist.',
      'Sauté kalonji (nigella seeds), green chilli, and diced tomato in 1 tsp oil.',
      'Toss in chhena with a pinch of turmeric, roasted jeera, and fresh coriander for 2–3 minutes.',
      'Plate alongside warm toasted multigrain bread.',
    ],
    ingredients: [
      { category: 'Dairy & Protein', name: 'Fresh Chhena / Soft Paneer', quantity: '125g' },
      { category: 'Dals, Grains & Atta', name: 'Multigrain Bread', quantity: '2 slices' },
    ],
  },
  {
    type: 'Breakfast',
    regions: ['east', 'north'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: true,
    allergens: [],
    proteinTag: 'sattu',
    dishName: 'Sattu Paratha (Minimal Oil) & Tomato Chutney',
    portionHousehold: '2 stuffed sattu parathas + 2 tbsp roasted tomato chutney',
    portionGrams: '60g wheat atta + 45g roasted chana sattu + 1 tsp oil',
    macros: { calories: 430, protein: 20, carbs: 58, fats: 12 },
    recipeNotes: [
      'Mix Bihar/Bengal chana sattu with ajwain, kalonji, green chilli, amchur, and lime juice.',
      'Stuff tightly inside whole wheat dough balls and roll evenly.',
      'Roast on a cast-iron tawa brushing lightly with 1 tsp mustard oil or ghee.',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Roasted Chana Sattu', quantity: '45g' },
      { category: 'Dals, Grains & Atta', name: 'Whole Wheat Atta', quantity: '60g' },
    ],
  },
  {
    type: 'Breakfast',
    regions: ['north', 'south', 'west', 'east'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: true,
    allergens: ['soy'],
    proteinTag: 'tofu',
    dishName: 'Masala Tofu Bhurji & Jowar Toast / Roti',
    portionHousehold: '1 katori spiced tofu bhurji + 2 thin phulkas',
    portionGrams: '140g firm tofu + 60g atta + 1 tsp oil',
    macros: { calories: 390, protein: 24, carbs: 38, fats: 15 },
    recipeNotes: [
      'Press firm tofu for 5 minutes and crumble finely.',
      'Sauté capsicum, tomato, turmeric, pav bhaji masala, and green chilli in 1 tsp oil.',
      'Toss tofu on high flame 3–4 minutes until lightly golden; serve with warm phulkas.',
    ],
    ingredients: [
      { category: 'Dairy & Protein', name: 'Firm Organic Tofu', quantity: '140g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Capsicum & Tomatoes', quantity: '140g' },
    ],
  },
  {
    type: 'Breakfast',
    regions: ['north', 'south', 'west', 'east'],
    diets: ['eggetarian', 'non_veg'],
    quick: true,
    allergens: ['gluten'],
    proteinTag: 'eggs',
    dishName: 'Desi Masala Egg Bhurji & 2 Phulkas',
    portionHousehold: '3 whole eggs bhurji (or 2 whole + 2 whites) + 2 phulkas',
    portionGrams: '180g eggs + 60g whole wheat atta + 1 tsp oil',
    macros: { calories: 430, protein: 27, carbs: 36, fats: 19 },
    recipeNotes: [
      'Sauté finely chopped green chilli, tomato, and coriander stems in 1 tsp oil or ghee.',
      'Crack in whisked eggs seasoned with turmeric, black pepper, and a pinch of chaat masala.',
      'Scramble softly on medium-low heat so the bhurji stays fluffy; serve with warm phulkas.',
    ],
    ingredients: [
      { category: 'Dairy & Protein', name: 'Farm Fresh Eggs', quantity: '3 eggs' },
      { category: 'Dals, Grains & Atta', name: 'Whole Wheat Atta', quantity: '60g' },
    ],
  },
  {
    type: 'Breakfast',
    regions: ['north', 'south', 'west', 'east'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg'],
    quick: true,
    allergens: ['dairy'],
    proteinTag: 'whey',
    dishName: 'Masala Oats & Whey Protein Bowl',
    portionHousehold: '1 big bowl oats + 1 scoop whey stirred in + 1 tbsp seeds',
    portionGrams: '50g rolled oats + 30g whey + 15g chia/flax seeds',
    macros: { calories: 410, protein: 32, carbs: 42, fats: 12 },
    recipeNotes: [
      'Cook rolled oats in water/milk with a pinch of cinnamon and cardamom until creamy.',
      'Remove from heat, let cool 60 seconds, then stir in 1 scoop unflavoured or vanilla whey smoothly.',
      'Top with toasted pumpkin/flax seeds and seasonal berries or sliced banana.',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Rolled Oats', quantity: '50g' },
      { category: 'Dairy & Protein', name: 'Whey Protein Isolate', quantity: '30g' },
      { category: 'Masalas & Pantry Staples', name: 'Chia & Flax Seeds Mix', quantity: '15g' },
    ],
  },

  // ================= LUNCH =================
  {
    type: 'Lunch',
    regions: ['north'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: false,
    allergens: ['gluten'],
    proteinTag: 'dal_sprouts',
    dishName: 'Punjabi Rajma Chawal & Cucumber Raita',
    portionHousehold: '1.5 katori rajma masala + 1 katori steamed rice + 1 katori salad',
    portionGrams: '70g raw rajma + 60g raw basmati rice + 100g kachumber',
    macros: { calories: 530, protein: 22, carbs: 84, fats: 11 },
    recipeNotes: [
      'Pressure cook soaked red rajma with bay leaf, black cardamom, and salt for 18–20 minutes.',
      'Simmer thick tomato puree with coriander, jeera, amchur, and a pinch of kasuri methi.',
      'Mash 1 tbsp rajma into the gravy for natural creamy body without heavy cream.',
      'Serve over fluffy steamed basmati rice with crisp cucumber-tomato kachumber.',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Chitra Rajma (Kidney Beans)', quantity: '70g' },
      { category: 'Dals, Grains & Atta', name: 'Basmati Rice', quantity: '60g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Cucumber & Tomatoes', quantity: '150g' },
    ],
  },
  {
    type: 'Lunch',
    regions: ['north'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg'],
    quick: true,
    allergens: ['dairy', 'gluten'],
    proteinTag: 'paneer',
    dishName: 'Palak Paneer, 2 Phulkas & Jeera Dal',
    portionHousehold: '1.5 katori palak paneer + 2 thin phulkas + 1 katori yellow dal',
    portionGrams: '100g paneer + 120g palak + 60g atta + 35g moong dal',
    macros: { calories: 560, protein: 30, carbs: 56, fats: 23 },
    recipeNotes: [
      'Blanch spinach for 2 minutes, shock in cold water, and blend smooth with green chilli.',
      'Simmer spinach puree with cumin tadka, tomato, garam masala, and lightly sautéed paneer cubes.',
      'Pair with 2 dry-roasted phulkas and a comforting katori of moong dal tadka.',
    ],
    ingredients: [
      { category: 'Dairy & Protein', name: 'Low-Fat Fresh Paneer', quantity: '100g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Fresh Spinach (Palak)', quantity: '120g' },
      { category: 'Dals, Grains & Atta', name: 'Yellow Moong Dal', quantity: '35g' },
    ],
  },
  {
    type: 'Lunch',
    regions: ['north', 'west'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: true,
    allergens: ['soy', 'gluten'],
    proteinTag: 'soya',
    dishName: 'Homestyle Soya Chunk Pulao & Kachumber',
    portionHousehold: '2 katori soya masala pulao + 1 katori cucumber-mint salad',
    portionGrams: '50g dry soya chunks + 60g basmati rice + 80g mixed veggies',
    macros: { calories: 510, protein: 31, carbs: 72, fats: 9 },
    recipeNotes: [
      'Boil soya chunks in salted water 5 minutes, squeeze thoroughly, and marinate in haldi + chilli + curd/lime.',
      'Sauté whole spices (tej patta, cinnamon, cloves), green beans, peas, and capsicum.',
      'Add soaked basmati rice and soya chunks; pressure cook 1 whistle and fluff gently with a fork.',
    ],
    ingredients: [
      { category: 'Dairy & Protein', name: 'Soya Chunks (Nutrela)', quantity: '50g' },
      { category: 'Dals, Grains & Atta', name: 'Basmati Rice', quantity: '60g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Green Peas & Beans', quantity: '80g' },
    ],
  },
  {
    type: 'Lunch',
    regions: ['south'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg'],
    quick: true,
    allergens: ['dairy'],
    proteinTag: 'curd_greek',
    dishName: 'South Indian Curd Rice, Dal Rasam & Poriyal',
    portionHousehold: '1.5 katori curd rice + 1 katori beans poriyal + 1 katori dal rasam',
    portionGrams: '65g cooked rice + 160g thick dahi + 100g green beans + 30g toor dal',
    macros: { calories: 490, protein: 20, carbs: 68, fats: 14 },
    recipeNotes: [
      'Mash warm rice lightly with thick fresh curd, splash of water, and pink salt.',
      'Top with sizzling mustard, urad dal, curry leaves, and dry red chilli tadka.',
      'Serve alongside coconut-tossed green beans poriyal and peppery tomato-dal rasam.',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Sona Masoori Rice', quantity: '65g' },
      { category: 'Dairy & Protein', name: 'Thick Fresh Curd (Dahi)', quantity: '160g' },
      { category: 'Fresh Sabzi & Fruits', name: 'French Beans & Curry Leaves', quantity: '120g' },
    ],
  },
  {
    type: 'Lunch',
    regions: ['south'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: false,
    allergens: [],
    proteinTag: 'dal_sprouts',
    dishName: 'Bisi Bele Bath with Roasted Chana Dal & Salad',
    portionHousehold: '1.5 katori vegetable bisi bele bath + 1/2 katori boiled chana',
    portionGrams: '55g rice + 45g toor dal + 100g mixed veg + 25g chana',
    macros: { calories: 520, protein: 21, carbs: 79, fats: 12 },
    recipeNotes: [
      'Pressure cook rice, toor dal, beans, drumstick, and bell pepper until soft.',
      'Stir in tangy tamarind extract and fresh bisi bele bath masala powder.',
      'Simmer 5 minutes until glossy and temper with curry leaves and mustard seeds.',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Toor Dal & Sona Masoori', quantity: '100g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Mixed Seasonal Sabzi', quantity: '120g' },
    ],
  },
  {
    type: 'Lunch',
    regions: ['west'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: false,
    allergens: [],
    proteinTag: 'dal_sprouts',
    dishName: 'Maharashtrian Matki Usal & Jowar Bhakri',
    portionHousehold: '1.5 katori matki usal + 2 thin jowar bhakris + cucumber salad',
    portionGrams: '75g sprouted matki + 65g jowar flour + 1 tsp oil',
    macros: { calories: 510, protein: 23, carbs: 78, fats: 11 },
    recipeNotes: [
      'Temper mustard seeds, jeera, hing, and curry leaves in 1.5 tsp oil.',
      'Add tomato puree, goda masala, haldi, and sprouted matki (moth beans); simmer 12 minutes.',
      'Pat soft gluten-free jowar bhakris with warm water and roast dry on a hot tawa.',
    ],
    ingredients: [
      { category: 'Fresh Sabzi & Fruits', name: 'Matki (Moth Bean) Sprouts', quantity: '100g' },
      { category: 'Dals, Grains & Atta', name: 'Jowar (Sorghum) Flour', quantity: '65g' },
    ],
  },
  {
    type: 'Lunch',
    regions: ['west'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg'],
    quick: true,
    allergens: ['dairy', 'gluten'],
    proteinTag: 'dal_sprouts',
    dishName: 'Gujarati Dal Dhokli & Kachumber',
    portionHousehold: '2 katori Gujarati dal dhokli + 1 katori fresh cucumber salad',
    portionGrams: '55g toor dal + 50g wheat atta strips + 1 tbsp peanuts (opt.)',
    macros: { calories: 495, protein: 20, carbs: 75, fats: 12 },
    recipeNotes: [
      'Whisk boiled toor dal with kokum/lime, pinch of jaggery, turmeric, and red chilli powder.',
      'Roll thin wheat dough spiced with ajwain, cut into diamond strips, and simmer in bubbling dal.',
      'Finish with mustard-clove-curry leaf tadka and generous coriander.',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Toor Dal', quantity: '55g' },
      { category: 'Dals, Grains & Atta', name: 'Whole Wheat Atta', quantity: '50g' },
    ],
  },
  {
    type: 'Lunch',
    regions: ['east'],
    diets: ['non_veg'],
    quick: false,
    allergens: [],
    proteinTag: 'fish',
    dishName: 'Bengali Macher Jhol & Steamed Parboiled Rice',
    portionHousehold: '2 pieces Rohu fish curry + 1.5 katori rice + 1 katori stir-fried greens',
    portionGrams: '160g rohu/katla fish + 65g raw rice + 1.5 tsp mustard oil',
    macros: { calories: 535, protein: 35, carbs: 64, fats: 14 },
    recipeNotes: [
      'Lightly sear turmeric-salted Rohu fillets in 1.5 tsp mustard oil until golden.',
      'Temper kalonji, green chilli, and tomato; add roasted cumin-coriander paste and warm water.',
      'Simmer fish gently for 6 minutes in the light aromatic jhol and serve with steamed rice.',
    ],
    ingredients: [
      { category: 'Dairy & Protein', name: 'Fresh Rohu / Katla Fish Steaks', quantity: '160g' },
      { category: 'Dals, Grains & Atta', name: 'Parboiled Rice (Usna Chawal)', quantity: '65g' },
      { category: 'Masalas & Pantry Staples', name: 'Kachi Ghani Mustard Oil', quantity: '15ml' },
    ],
  },
  {
    type: 'Lunch',
    regions: ['east'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: true,
    allergens: [],
    proteinTag: 'dal_sprouts',
    dishName: 'Odisha-Style Moong Dal Khichdi & Begun Bhaja',
    portionHousehold: '2 katori vegetable khichdi + 3 shallow-pan eggplant slices',
    portionGrams: '50g rice + 55g yellow moong + 100g brinjal & lauki',
    macros: { calories: 495, protein: 19, carbs: 80, fats: 10 },
    recipeNotes: [
      'Dry-roast yellow moong dal 2 minutes for a nutty aroma; pressure cook with rice, lauki, and turmeric.',
      'Finish with a light panch-phoron (five-spice) tadka in 1 tsp oil or ghee.',
      'Pan-sear thin turmeric-rubbed brinjal rounds until tender inside and crisp outside.',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Yellow Moong Dal', quantity: '55g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Bottle Gourd (Lauki) & Brinjal', quantity: '180g' },
    ],
  },
  {
    type: 'Lunch',
    regions: ['north', 'south', 'west', 'east'],
    diets: ['non_veg'],
    quick: true,
    allergens: ['gluten'],
    proteinTag: 'chicken',
    dishName: 'Home-Style Chicken Curry, 2 Phulkas & Dal',
    portionHousehold: '1.5 katori chicken curry + 2 phulkas + 1 katori salad',
    portionGrams: '160g chicken breast/thigh + 60g atta + 1.5 tsp oil',
    macros: { calories: 540, protein: 40, carbs: 48, fats: 18 },
    recipeNotes: [
      'Marinate cubed chicken with turmeric, Kashmiri chilli, cumin, and 2 tbsp curd/lime.',
      'Simmer gently in a spiced tomato-coriander gravy with minimal oil.',
      'Serve hot with 2 fresh phulkas and crisp cucumber-lemon salad.',
    ],
    ingredients: [
      { category: 'Dairy & Protein', name: 'Skinless Chicken Breast', quantity: '160g' },
      { category: 'Dals, Grains & Atta', name: 'Whole Wheat Atta', quantity: '60g' },
    ],
  },
  {
    type: 'Lunch',
    regions: ['north', 'south', 'west', 'east'],
    diets: ['eggetarian', 'non_veg'],
    quick: true,
    allergens: [],
    proteinTag: 'eggs',
    dishName: 'Dhaba-Style Boiled Egg Curry & Steamed Rice',
    portionHousehold: '2 boiled eggs + 1 katori masala gravy + 1.5 katori rice',
    portionGrams: '110g eggs + 65g raw rice + 1.5 tsp oil',
    macros: { calories: 515, protein: 22, carbs: 70, fats: 16 },
    recipeNotes: [
      'Hard-boil 2 eggs, slit lightly, and sear briefly with haldi and chilli powder.',
      'Simmer spiced tomato-coriander gravy with kasuri methi; fold eggs in for 4 minutes.',
      'Pair with fluffy steamed rice and cucumber-mint salad.',
    ],
    ingredients: [
      { category: 'Dairy & Protein', name: 'Farm Fresh Eggs', quantity: '2 eggs' },
      { category: 'Dals, Grains & Atta', name: 'Basmati / Sona Masoori Rice', quantity: '65g' },
    ],
  },

  // ================= SNACK =================
  {
    type: 'Snack',
    regions: ['north', 'east'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: true,
    allergens: [],
    proteinTag: 'sattu',
    dishName: 'Chilled Masala Sattu Sharbat & Roasted Makhana',
    portionHousehold: '1 tall glass (300ml) sattu drink + 1 katori roasted makhana',
    portionGrams: '35g roasted chana sattu + 20g makhana + 1/2 lemon',
    macros: { calories: 235, protein: 13, carbs: 35, fats: 4 },
    recipeNotes: [
      'Whisk 3 tbsp roasted chana sattu into chilled water with black salt, roasted jeera, mint, and fresh lemon juice.',
      'Dry-roast fox nuts (makhana) in a kadhai with a pinch of turmeric and chaat masala until crunchy.',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Roasted Chana Sattu', quantity: '35g' },
      { category: 'Masalas & Pantry Staples', name: 'Phool Makhana (Fox Nuts)', quantity: '20g' },
    ],
  },
  {
    type: 'Snack',
    regions: ['north', 'west', 'south', 'east'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: true,
    allergens: [],
    proteinTag: 'dal_sprouts',
    dishName: 'Chatpata Boiled Chana & Cucumber Chaat',
    portionHousehold: '1 big katori kala chana chaat + 1 green tea / black coffee',
    portionGrams: '100g boiled kala chana + 80g cucumber & tomato + lime',
    macros: { calories: 215, protein: 12, carbs: 34, fats: 3 },
    recipeNotes: [
      'Toss boiled kala chana with diced cucumber, tomato, green chilli, and fresh coriander.',
      'Season with roasted cumin, chaat masala, black salt, and freshly squeezed nimbu.',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Kala Chana (Black Chickpea)', quantity: '45g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Lemons & Cucumber', quantity: '100g' },
    ],
  },
  {
    type: 'Snack',
    regions: ['north', 'south', 'west', 'east'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg'],
    quick: true,
    allergens: ['dairy', 'nuts'],
    proteinTag: 'curd_greek',
    dishName: 'Greek Yogurt / Hung Curd Fruit Bowl',
    portionHousehold: '1 katori thick curd + 1 sliced guava/apple + 6 almonds',
    portionGrams: '150g Greek yogurt/dahi + 100g fruit + 8g almonds',
    macros: { calories: 225, protein: 16, carbs: 23, fats: 8 },
    recipeNotes: [
      'Scoop chilled Greek yogurt (or muslin-strained dahi) into a bowl.',
      'Top with diced guava or apple, a pinch of elaichi/cinnamon, and chopped soaked almonds.',
    ],
    ingredients: [
      { category: 'Dairy & Protein', name: 'Greek Yogurt / Thick Curd', quantity: '150g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Seasonal Fruit (Guava/Apple)', quantity: '120g' },
      { category: 'Masalas & Pantry Staples', name: 'California Almonds', quantity: '10g' },
    ],
  },
  {
    type: 'Snack',
    regions: ['north', 'south', 'west', 'east'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg'],
    quick: true,
    allergens: ['dairy'],
    proteinTag: 'whey',
    dishName: 'Post-Workout Whey Shake & Roasted Chana',
    portionHousehold: '1 scoop whey in chilled water + 1 small handful roasted chana',
    portionGrams: '30g whey protein + 20g roasted chana',
    macros: { calories: 205, protein: 28, carbs: 14, fats: 3 },
    recipeNotes: [
      'Shake 1 level scoop whey isolate with 250ml chilled water or unsweetened almond milk.',
      'Crunchy roasted chana on the side keeps evening cravings quiet till dinner.',
    ],
    ingredients: [
      { category: 'Dairy & Protein', name: 'Whey Protein Isolate', quantity: '30g' },
      { category: 'Masalas & Pantry Staples', name: 'Roasted Chana (Bhuna)', quantity: '20g' },
    ],
  },
  {
    type: 'Snack',
    regions: ['west', 'south'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: true,
    allergens: ['peanuts'],
    proteinTag: 'dal_sprouts',
    dishName: 'Roasted Murmura & Peanut Sundal',
    portionHousehold: '1.5 katori dry bhel + 1/2 katori steamed peanut-chana sundal',
    portionGrams: '30g murmura + 30g chana + 15g roasted peanuts',
    macros: { calories: 230, protein: 10, carbs: 32, fats: 7 },
    recipeNotes: [
      'Crisp puffed rice in a dry kadhai with turmeric and curry leaves.',
      'Toss with steamed sundal, chopped tomato, coriander, and lemon juice right before eating.',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Puffed Rice (Murmura)', quantity: '30g' },
      { category: 'Masalas & Pantry Staples', name: 'Raw Peanuts', quantity: '15g' },
    ],
  },
  {
    type: 'Snack',
    regions: ['north', 'south', 'west', 'east'],
    diets: ['eggetarian', 'non_veg'],
    quick: true,
    allergens: [],
    proteinTag: 'eggs',
    dishName: 'Pepper-Lemon Boiled Eggs & Sprouts',
    portionHousehold: '2 boiled eggs (or 3 whites + 1 whole) + 1/2 katori cucumber',
    portionGrams: '110g eggs + 75g cucumber sticks',
    macros: { calories: 195, protein: 15, carbs: 6, fats: 12 },
    recipeNotes: [
      'Halve 2 warm boiled eggs and crack black pepper, pink salt, and chaat masala on top.',
      'Pair with chilled cucumber-mint sticks for volume and hydration.',
    ],
    ingredients: [
      { category: 'Dairy & Protein', name: 'Farm Fresh Eggs', quantity: '2 eggs' },
    ],
  },

  // ================= DINNER =================
  {
    type: 'Dinner',
    regions: ['north'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg'],
    quick: true,
    allergens: ['dairy', 'gluten'],
    proteinTag: 'paneer',
    dishName: 'Tandoori Paneer Tikka & 1 Multigrain Roti',
    portionHousehold: '150g grilled paneer tikka + 1 multigrain phulka + mint chutney',
    portionGrams: '150g low-fat paneer + 100g bell peppers + 30g atta',
    macros: { calories: 470, protein: 32, carbs: 32, fats: 23 },
    recipeNotes: [
      'Marinate paneer cubes & diced capsicum in hung curd, ajwain, kasuri methi, turmeric, and Kashmiri chilli for 15 minutes.',
      'Air-fry, oven-grill, or sear on a non-stick tawa until lightly charred on all edges.',
      'Serve hot with mint-coriander chutney and 1 soft multigrain phulka.',
    ],
    ingredients: [
      { category: 'Dairy & Protein', name: 'Low-Fat Fresh Paneer', quantity: '150g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Bell Peppers (Capsicum)', quantity: '100g' },
    ],
  },
  {
    type: 'Dinner',
    regions: ['north', 'west'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: true,
    allergens: [],
    proteinTag: 'dal_sprouts',
    dishName: 'Lauki Chana Dal & 2 Thin Jowar/Wheat Rotis',
    portionHousehold: '1.5 katori lauki chana dal + 2 phulkas + kachumber',
    portionGrams: '55g chana dal + 150g lauki + 60g atta + 1 tsp oil',
    macros: { calories: 435, protein: 18, carbs: 69, fats: 9 },
    recipeNotes: [
      'Pressure cook soaked chana dal with cubed bottle gourd (lauki), turmeric, and rock salt.',
      'Prepare a light jeera-hing-tomato tadka with 1 tsp ghee/oil and green chilli.',
      'Enjoy light and warm before 8:30 PM with 2 soft phulkas.',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Chana Dal (Split Bengal Gram)', quantity: '55g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Bottle Gourd (Lauki)', quantity: '150g' },
    ],
  },
  {
    type: 'Dinner',
    regions: ['south'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: true,
    allergens: [],
    proteinTag: 'dal_sprouts',
    dishName: 'Soft Appam / Dosa with Vegetable Kurma & Dal',
    portionHousehold: '2 lacy appams (or thin dosas) + 1.5 katori veg kurma',
    portionGrams: '140g appam batter + 160g mixed veg + 40g moong dal',
    macros: { calories: 425, protein: 14, carbs: 64, fats: 12 },
    recipeNotes: [
      'Swirl fermented appam batter in a kadhai so edges turn lacy crisp while centre stays soft.',
      'Simmer beans, peas, lauki, and cooked moong dal in a light coconut-fennel-curry-leaf kurma.',
      'Light on the stomach and naturally rich in gut-friendly fermented carbs.',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Appam / Dosa Batter', quantity: '150g' },
      { category: 'Masalas & Pantry Staples', name: 'Light Coconut Milk', quantity: '100ml' },
    ],
  },
  {
    type: 'Dinner',
    regions: ['west'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: true,
    allergens: [],
    proteinTag: 'dal_sprouts',
    dishName: 'Gujarati Moong-Bajra Khichdi & Kadhi',
    portionHousehold: '1.5 katori moong khichdi + 1 katori light kadhi / dal soup',
    portionGrams: '50g moong dal + 45g bajra/rice + 150ml buttermilk kadhi',
    macros: { calories: 420, protein: 18, carbs: 66, fats: 9 },
    recipeNotes: [
      'Pressure cook green moong dal and rice/bajra with haldi and salt until softly comforting.',
      'Simmer spiced buttermilk with 1 tbsp besan, curry leaves, cloves, and mustard seeds (or clear dal soup for Vegan).',
    ],
    ingredients: [
      { category: 'Dals, Grains & Atta', name: 'Green Split Moong Dal', quantity: '50g' },
      { category: 'Dals, Grains & Atta', name: 'Bajra / Rice Mix', quantity: '45g' },
    ],
  },
  {
    type: 'Dinner',
    regions: ['east'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: false,
    allergens: [],
    proteinTag: 'dal_sprouts',
    dishName: 'Bengali Ridge Gourd Posto & Masoor/Moong Dal',
    portionHousehold: '1.5 katori jhinge posto + 1 katori dal + 2 thin phulkas',
    portionGrams: '180g ridge gourd + 25g poppy seeds + 45g dal + 55g atta',
    macros: { calories: 445, protein: 16, carbs: 60, fats: 16 },
    recipeNotes: [
      'Soak poppy seeds (posto) 20 minutes and grind with 1 green chilli into a silky paste.',
      'Temper kalonji in 1 tsp mustard oil, sauté ridge gourd (jhinge) until tender, and fold in posto paste.',
      'Pair with lightly tempered dal and 2 soft wheat phulkas.',
    ],
    ingredients: [
      { category: 'Fresh Sabzi & Fruits', name: 'Ridge Gourd (Jhinge/Turai)', quantity: '180g' },
      { category: 'Masalas & Pantry Staples', name: 'White Poppy Seeds (Posto)', quantity: '25g' },
    ],
  },
  {
    type: 'Dinner',
    regions: ['north', 'south', 'west', 'east'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: true,
    allergens: ['soy'],
    proteinTag: 'tofu',
    dishName: 'Kadhai Tofu Masala & 2 Thin Phulkas',
    portionHousehold: '1.5 katori kadhai tofu + 2 phulkas + cucumber salad',
    portionGrams: '160g firm tofu + 100g capsicum & tomato + 55g atta',
    macros: { calories: 450, protein: 26, carbs: 46, fats: 18 },
    recipeNotes: [
      'Dry-roast coriander seeds, dried red chilli, and cumin; crush coarsely for fresh kadhai masala.',
      'Toss seared tofu cubes and chunky bell peppers in spiced tomato masala until glossy.',
      'Serve hot with 2 thin whole wheat phulkas.',
    ],
    ingredients: [
      { category: 'Dairy & Protein', name: 'Firm Organic Tofu', quantity: '160g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Capsicum & Tomatoes', quantity: '120g' },
    ],
  },
  {
    type: 'Dinner',
    regions: ['north', 'south', 'west', 'east'],
    diets: ['veg', 'eggetarian', 'jain', 'non_veg', 'vegan'],
    quick: true,
    allergens: ['soy'],
    proteinTag: 'soya',
    dishName: 'Soya Keema Matar & 1.5 Multigrain Roti',
    portionHousehold: '1.5 katori soya keema matar + 1.5 phulka + green salad',
    portionGrams: '50g soya granules + 60g green peas + 45g atta',
    macros: { calories: 440, protein: 32, carbs: 56, fats: 9 },
    recipeNotes: [
      'Soak soya granules in hot salted water 5 minutes, squeeze dry thoroughly.',
      'Cook with diced tomato, peas, garam masala, and kasuri methi until richly fragrant.',
      'High-protein, low-fat dinner ideal for recovery and fat loss.',
    ],
    ingredients: [
      { category: 'Dairy & Protein', name: 'Soya Granules', quantity: '50g' },
      { category: 'Fresh Sabzi & Fruits', name: 'Green Peas', quantity: '60g' },
    ],
  },
  {
    type: 'Dinner',
    regions: ['north', 'south', 'west', 'east'],
    diets: ['non_veg'],
    quick: true,
    allergens: [],
    proteinTag: 'chicken',
    dishName: 'Pepper-Coriander Grilled Chicken & Stir-Fry Sabzi',
    portionHousehold: '160g tawa chicken tikka + 1 katori sautéed greens + 1 roti',
    portionGrams: '160g chicken breast + 120g beans/broccoli + 35g atta',
    macros: { calories: 445, protein: 42, carbs: 32, fats: 16 },
    recipeNotes: [
      'Marinate chicken strips in black pepper, lemon, turmeric, jeera, and 1 tbsp curd.',
      'Sear on a hot cast-iron tawa 4 minutes per side until juicy and lightly charred.',
      'Serve alongside sautéed beans, capsicum, and 1 soft wheat roti.',
    ],
    ingredients: [
      { category: 'Dairy & Protein', name: 'Skinless Chicken Breast', quantity: '160g' },
      { category: 'Fresh Sabzi & Fruits', name: 'French Beans & Broccoli', quantity: '120g' },
    ],
  },
  {
    type: 'Dinner',
    regions: ['north', 'south', 'west', 'east'],
    diets: ['non_veg'],
    quick: true,
    allergens: [],
    proteinTag: 'fish',
    dishName: 'Coastal Tawa Fish & Clear Dal-Veg Soup',
    portionHousehold: '150g masala tawa fish + 1.5 katori moong-veg soup',
    portionGrams: '150g fish fillet + 35g yellow moong dal + 100g veggies',
    macros: { calories: 405, protein: 38, carbs: 30, fats: 14 },
    recipeNotes: [
      'Rub fish fillets with turmeric, Kashmiri chilli, crushed pepper, and kokum/lime juice.',
      'Pan-sear 3 minutes per side in 1 tsp oil with curry leaves.',
      'Pair with a warm light moong dal and drumstick/spinach soup.',
    ],
    ingredients: [
      { category: 'Dairy & Protein', name: 'Fresh Fish Fillets (Surmai/Rohu)', quantity: '150g' },
      { category: 'Dals, Grains & Atta', name: 'Yellow Moong Dal', quantity: '35g' },
    ],
  },
  {
    type: 'Dinner',
    regions: ['north', 'south', 'west', 'east'],
    diets: ['eggetarian', 'non_veg'],
    quick: true,
    allergens: [],
    proteinTag: 'eggs',
    dishName: 'Masala Egg White Omelette & 1 Jowar/Wheat Roti',
    portionHousehold: '2 whole + 2 egg whites omelette + 1 roti + 1 katori sabzi',
    portionGrams: '175g eggs + 80g veggies + 35g atta',
    macros: { calories: 410, protein: 28, carbs: 34, fats: 17 },
    recipeNotes: [
      'Whisk eggs with finely diced spinach, tomato, green chilli, and fresh coriander.',
      'Cook slowly on a lightly greased tawa until set with crisp golden edges.',
      'Fold around light sautéed sabzi and serve with 1 warm roti.',
    ],
    ingredients: [
      { category: 'Dairy & Protein', name: 'Farm Fresh Eggs', quantity: '4 eggs' },
    ],
  },
];

function computeDailyTargets(profile) {
  const heightCm =
    profile.heightUnit === 'ft'
      ? Math.round((Number(profile.heightFt || 5) * 12 + Number(profile.heightIn || 8)) * 2.54)
      : Number(profile.heightCm || 170);

  const weight = Number(profile.currentWeightKg || 72);
  const age = Number(profile.age || 27);

  // Mifflin-St Jeor equation
  const genderOffset = profile.gender === 'female' ? -161 : profile.gender === 'male' ? 5 : -78;
  const bmr = 10 * weight + 6.25 * heightCm - 5 * age + genderOffset;
  const multiplier = ACTIVITY_MULTIPLIERS[profile.activityLevel] || 1.55;
  const tdee = bmr * multiplier;

  const goal = GOAL_CONFIG[profile.goal] || GOAL_CONFIG.maintenance;
  const calories = Math.max(1300, Math.round((tdee * goal.factor) / 10) * 10);

  const protein = Math.round((calories * goal.p) / 4);
  const carbs = Math.round((calories * goal.c) / 4);
  const fats = Math.round((calories * goal.f) / 9);

  return { calories, protein, carbs, fats };
}

function normalizeExclusions(profile) {
  const allergyMap = {
    'Lactose Intolerant': ['dairy'],
    'No Soy Chunks': ['soy'],
    'Gluten Free': ['gluten'],
    'No Peanuts': ['peanuts'],
    'No Mushrooms': ['mushroom'],
    'No Tree Nuts': ['nuts'],
    'No Shellfish': ['shellfish'],
  };

  const blockedAllergens = new Set();
  for (const a of profile.allergies || []) {
    for (const tag of allergyMap[a] || []) blockedAllergens.add(tag);
  }

  const customWords = String(profile.customExclusions || '')
    .toLowerCase()
    .split(/[,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  return { blockedAllergens, customWords };
}

function filterDishes(type, profile, { blockedAllergens, customWords }) {
  const diet = profile.diet || 'veg';
  const eligible = DISH_BANK.filter((d) => {
    if (d.type !== type) return false;
    if (!d.diets.includes(diet)) return false;
    if (d.allergens.some((a) => blockedAllergens.has(a))) return false;
    const text = (d.dishName + ' ' + d.portionHousehold).toLowerCase();
    if (customWords.some((w) => w.length >= 3 && text.includes(w))) return false;
    return true;
  });

  if (eligible.length === 0) {
    // Graceful safety net ignoring allergen soft preference only if zero matches remain
    return DISH_BANK.filter((d) => d.type === type && d.diets.includes(diet));
  }

  return eligible;
}

function scoreDish(dish, profile) {
  let score = 0;
  if (dish.regions.includes(profile.region)) score += 4;
  if (profile.cookingEffort === 'quick' && dish.quick) score += 2;
  if (profile.proteinSources?.includes(dish.proteinTag)) score += 3;
  // Slightly prefer protein-rich dishes for fat loss / recomposition
  if ((profile.goal === 'fat_loss' || profile.goal === 'recomposition') && dish.macros.protein >= 20) {
    score += 1;
  }
  return score;
}

function scaleMacros(macros, factor) {
  const clamped = Math.max(0.68, Math.min(1.65, factor));
  const protein = Math.round(macros.protein * clamped);
  const carbs = Math.round(macros.carbs * clamped);
  const fats = Math.round(macros.fats * clamped);
  const calories = Math.round(protein * 4 + carbs * 4 + fats * 9);
  return { calories, protein, carbs, fats };
}

function sumMacros(meals) {
  return meals.reduce(
    (acc, m) => ({
      calories: acc.calories + m.macros.calories,
      protein: acc.protein + m.macros.protein,
      carbs: acc.carbs + m.macros.carbs,
      fats: acc.fats + m.macros.fats,
    }),
    { calories: 0, protein: 0, carbs: 0, fats: 0 }
  );
}

function buildSubstitutions(chosenDish, candidates, scaleFactor, profile) {
  const others = candidates
    .filter((d) => d.dishName !== chosenDish.dishName)
    .sort((a, b) => Math.abs(a.macros.protein - chosenDish.macros.protein) - Math.abs(b.macros.protein - chosenDish.macros.protein));

  const dietNote =
    profile.diet === 'jain'
      ? 'Jain-safe (no onion/garlic/root veg)'
      : profile.diet === 'vegan'
      ? '100% plant-based swap'
      : 'Macro-matched Indian alternative';

  return others.slice(0, 3).map((alt) => {
    const altMacros = scaleMacros(alt.macros, scaleFactor);
    const diffP = altMacros.protein - Math.round(chosenDish.macros.protein * scaleFactor);
    const proteinNote =
      Math.abs(diffP) <= 3
        ? 'Nearly identical protein'
        : diffP > 0
        ? `+${diffP}g extra protein`
        : `${diffP}g lighter protein`;
    return {
      dishName: alt.dishName,
      portionHousehold: alt.portionHousehold,
      macros: altMacros,
      reason: `${proteinNote} · ${dietNote}`,
    };
  });
}

function aggregateGroceries(usedDishes, profile) {
  const buckets = {
    'Fresh Sabzi & Fruits': new Map(),
    'Dairy & Protein': new Map(),
    'Dals, Grains & Atta': new Map(),
    'Masalas & Pantry Staples': new Map(),
  };

  const addItem = (category, name, quantity) => {
    const map = buckets[category] || buckets['Masalas & Pantry Staples'];
    const existing = map.get(name);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(name, { name, quantity, count: 1 });
    }
  };

  for (const dish of usedDishes) {
    for (const ing of dish.ingredients || []) {
      addItem(ing.category, ing.name, ing.quantity);
    }
  }

  // Always include essential Indian kitchen staples tailored to Jain/Vegan
  addItem('Fresh Sabzi & Fruits', 'Fresh Coriander & Green Chillies', '1 bunch + 100g');
  addItem('Fresh Sabzi & Fruits', 'Fresh Lemons', '6 pcs');
  if (profile.diet !== 'jain') {
    addItem('Fresh Sabzi & Fruits', 'Ginger & Garlic (optional tadka)', '100g');
  }
  addItem('Masalas & Pantry Staples', 'Haldi, Jeera, Dhaniya & Garam Masala', '1 pack each');
  addItem('Masalas & Pantry Staples', 'Pink Salt / Rock Salt & Black Pepper', '1 pack');
  addItem('Masalas & Pantry Staples', 'Kasuri Methi & Hing (Asafoetida)', '1 small box');
  if (profile.diet === 'vegan') {
    addItem('Masalas & Pantry Staples', 'Cold-Pressed Groundnut / Mustard Oil', '500 ml');
  } else {
    addItem('Masalas & Pantry Staples', 'A2 Desi Ghee', '250 ml');
  }

  const formatWeeklyQty = (item) => {
    if (item.count <= 1) return item.quantity;
    const match = String(item.quantity).match(/^(\d+(?:\.\d+)?)\s*(g|ml|pcs|eggs|slices)$/i);
    if (!match) return `${item.quantity} × ${item.count}`;
    const total = Number(match[1]) * item.count;
    const unit = match[2].toLowerCase();
    if (unit === 'g' && total >= 1000) return `${(total / 1000).toFixed(1).replace(/\.0$/, '')} kg`;
    if (unit === 'ml' && total >= 1000) return `${(total / 1000).toFixed(1).replace(/\.0$/, '')} L`;
    if (unit === 'eggs') return total >= 12 ? `${Math.ceil(total / 6) * 6} eggs (${Math.ceil(total / 12)} dozen)` : `${total} eggs`;
    return `${Math.round(total)} ${unit}`;
  };

  return Object.entries(buckets).map(([category, map]) => ({
    category,
    items: [...map.values()].map((item) => ({
      name: item.name,
      quantity: formatWeeklyQty(item),
      checked: false,
    })),
  }));
}

export function generateIndianDietPlan(profile) {
  const dailyTargets = computeDailyTargets(profile);
  const exclusions = normalizeExclusions(profile);

  const breakfasts = filterDishes('Breakfast', profile, exclusions).sort(
    (a, b) => scoreDish(b, profile) - scoreDish(a, profile)
  );
  const lunches = filterDishes('Lunch', profile, exclusions).sort(
    (a, b) => scoreDish(b, profile) - scoreDish(a, profile)
  );
  const snacks = filterDishes('Snack', profile, exclusions).sort(
    (a, b) => scoreDish(b, profile) - scoreDish(a, profile)
  );
  const dinners = filterDishes('Dinner', profile, exclusions).sort(
    (a, b) => scoreDish(b, profile) - scoreDish(a, profile)
  );

  // Typical meal count: 3 (B,L,D), 4 (B,L,S,D), 5 (B,S1,L,S2,D)
  const mealsPerDay = Number(profile.mealsPerDay) || 4;
  const usedDishes = [];

  const scaleFactor = dailyTargets.calories / (mealsPerDay === 3 ? 1400 : mealsPerDay === 5 ? 1850 : 1620);

  const weeklyPlan = DAYS.map((day, idx) => {
    const b = breakfasts[idx % breakfasts.length];
    const l = lunches[idx % lunches.length];
    const s1 = snacks[idx % snacks.length];
    const s2 = snacks[(idx + 1) % snacks.length];
    const d = dinners[idx % dinners.length];

    const slotSequence =
      mealsPerDay === 3
        ? [
            { type: 'Breakfast', dish: b, pool: breakfasts, factor: scaleFactor * 1.05 },
            { type: 'Lunch', dish: l, pool: lunches, factor: scaleFactor * 1.05 },
            { type: 'Dinner', dish: d, pool: dinners, factor: scaleFactor * 1.0 },
          ]
        : mealsPerDay === 5
        ? [
            { type: 'Breakfast', dish: b, pool: breakfasts, factor: scaleFactor * 0.96 },
            { type: 'Snack', dish: s2, pool: snacks, factor: scaleFactor * 0.85 },
            { type: 'Lunch', dish: l, pool: lunches, factor: scaleFactor * 1.0 },
            { type: 'Snack', dish: s1, pool: snacks, factor: scaleFactor * 0.9 },
            { type: 'Dinner', dish: d, pool: dinners, factor: scaleFactor * 0.94 },
          ]
        : [
            { type: 'Breakfast', dish: b, pool: breakfasts, factor: scaleFactor },
            { type: 'Lunch', dish: l, pool: lunches, factor: scaleFactor },
            { type: 'Snack', dish: s1, pool: snacks, factor: scaleFactor * 0.98 },
            { type: 'Dinner', dish: d, pool: dinners, factor: scaleFactor },
          ];

    const meals = slotSequence.map((slot, mIdx) => {
      usedDishes.push(slot.dish);
      const macros = scaleMacros(slot.dish.macros, slot.factor);
      const portionNote =
        slot.factor > 1.18
          ? `${slot.dish.portionHousehold} (larger portion)`
          : slot.factor < 0.85
          ? `${slot.dish.portionHousehold} (lighter portion)`
          : slot.dish.portionHousehold;

      const recipeNotes =
        profile.diet === 'jain'
          ? [...slot.dish.recipeNotes, 'Jain prep note: Skip onion, garlic, ginger, potato, carrot & root veggies; use hing + jeera for aromatic tadka.']
          : slot.dish.recipeNotes;

      return {
        id: `${day.toLowerCase().slice(0, 3)}-m${mIdx + 1}`,
        type: slot.type,
        dishName: slot.dish.dishName,
        portionHousehold: portionNote,
        portionGrams: slot.dish.portionGrams,
        macros,
        recipeNotes,
        substitutions: buildSubstitutions(slot.dish, slot.pool, slot.factor, profile),
      };
    });

    return {
      day,
      totalMacros: sumMacros(meals),
      meals,
    };
  });

  const regionLabel = REGION_META[profile.region]?.label || 'Indian';
  const dietLabel = DIET_LABEL[profile.diet] || 'Balanced';
  const goalLabel = GOAL_CONFIG[profile.goal]?.label || 'Wellness';

  const planTitle = `${regionLabel} ${dietLabel} ${goalLabel} Plan`;

  return {
    plan: {
      planTitle,
      dailyTargets,
      weeklyPlan,
      groceryList: aggregateGroceries(usedDishes, profile),
    },
    metadata: {
      generatedAt: new Date().toISOString(),
      source: 'local-engine',
      regionLabel: profile.state ? `${regionLabel} · ${profile.state}` : regionLabel,
      dietLabel,
      goalLabel,
      hydrationLiters: Math.max(2.2, Math.min(4.5, Number(((profile.currentWeightKg || 72) * 0.038).toFixed(1)))),
    },
  };
}
