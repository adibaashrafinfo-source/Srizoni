/** Short buying advice under the products of a main category (first page only). Categories the admin adds simply have none. */
export type CategoryTips = { description: string; intro: string; tips: string[]; guides: string[] };

export const CATEGORY_TIPS: Record<string, CategoryTips> = {
  electronics: {
    description: "Shop electronics online in Bangladesh: phones, tablets, headphones, wearables and chargers from many sellers. Pay by bKash, Nagad or cash on delivery.",
    intro: "With electronics, the model number matters more than the photo. Two products can look the same and be a generation apart.",
    tips: ["Check the exact model, the storage and the colour before you order.", "Ask who gives the warranty, the brand or the shop, and for how long.", "Look at the plug and the voltage: it should accept 220 V.", "Keep the box and the receipt until the return period is over."],
    guides: ["how-to-choose-a-fast-charger", "how-to-choose-a-power-bank"],
  },
  fashion: {
    description: "Shop fashion online in Bangladesh: men's and women's clothing, bags and accessories from many sellers. Pay by bKash, Nagad or cash on delivery.",
    intro: "Size is the most common reason clothes go back. Measure something that fits you and compare it with the size chart, whatever the letter says.",
    tips: ["Read the fabric: cotton breathes in the heat, blends crease less.", "Colours can look different on a phone screen, so look at every photo.", "For a set, check which pieces are included and whether they are stitched.", "Check the washing advice before you buy anything embroidered."],
    guides: ["how-to-measure-clothes-size"],
  },
  "home-garden": {
    description: "Shop home and garden online in Bangladesh: decor, lighting, storage and organisers from many sellers. Pay by bKash, Nagad or cash on delivery.",
    intro: "Measure first. A shelf, a rug or a curtain that looks right in a photo can still be the wrong size for your room.",
    tips: ["Mark the size on your floor or wall with tape to see how it will look.", "For lights, check the bulb type, the watts and whether a bulb is included.", "For bedsheets, compare the size in inches with your mattress, not only \"king\" or \"double\".", "For fragile things, photograph the parcel before you open it."],
    guides: ["safe-online-shopping-bangladesh"],
  },
  beauty: {
    description: "Shop beauty online in Bangladesh: skin care, hair care and makeup from many sellers. Pay by bKash, Nagad or cash on delivery.",
    intro: "Read the ingredients and the expiry date first. A good product for someone else may not suit your skin.",
    tips: ["Try a new product on a small patch of skin and wait a day.", "Check the expiry date and the seal as soon as it arrives.", "Avoid creams that promise to whiten skin in a few days.", "Ask a doctor before you use a new product on irritated skin or during pregnancy."],
    guides: ["safe-online-shopping-bangladesh"],
  },
  sports: {
    description: "Shop sports and fitness online in Bangladesh: equipment, camping gear and sportswear from many sellers. Pay by bKash, Nagad or cash on delivery.",
    intro: "Buy for the exercise you will really do each week. Start light and add weight later.",
    tips: ["Check the largest weight the equipment is made to hold.", "Measure the space you need to move, not only the size of the equipment.", "For weights, check if the figure is for one piece or for the pair.", "Choose quick-drying cloth for our humid weather."],
    guides: ["how-to-measure-clothes-size"],
  },
  kids: {
    description: "Shop for kids online in Bangladesh: baby clothing, toys, games and school supplies from many sellers. Pay by bKash, Nagad or cash on delivery.",
    intro: "Go by the age on the label. It is there for safety, not only for how difficult a toy is.",
    tips: ["Keep small parts away from children under three.", "Choose soft cotton for babies and wash new clothes before the first use.", "Children grow quickly: compare the height on the size chart, not only the age.", "Check that battery covers close with a screw."],
    guides: ["how-to-measure-clothes-size"],
  },
  kitchen: {
    description: "Shop kitchen online in Bangladesh: cookware, appliances, dining and serveware from many sellers. Pay by bKash, Nagad or cash on delivery.",
    intro: "Think about your stove and the number of people you cook for before you look at the price.",
    tips: ["Check that a pan suits your stove. Induction needs a base that a magnet sticks to.", "For appliances, compare the watts and the size in litres.", "Use wooden or silicone spoons in non-stick pans.", "Ask if spare parts, such as blender jars, are sold separately."],
    guides: ["safe-online-shopping-bangladesh"],
  },
  automotive: {
    description: "Shop car and bike accessories online in Bangladesh: holders, covers, tools and care products from many sellers. Pay by bKash, Nagad or cash on delivery.",
    intro: "Know your model and year. Many accessories fit only some cars or bikes, even within one brand.",
    tips: ["Compare the measurements with your own car or bike.", "For anything electric, check if it needs 12 V or USB.", "Have wiring done by a mechanic if you are not sure.", "Nothing you add should block your view or an airbag."],
    guides: ["how-to-choose-a-fast-charger"],
  },
  pets: {
    description: "Shop pet supplies online in Bangladesh: things for dogs and cats, and everyday pet care from many sellers. Pay by bKash, Nagad or cash on delivery.",
    intro: "Measure your pet before you buy a collar, a bed or a carrier, and change food slowly.",
    tips: ["Measure the neck and chest, and leave room for two fingers under a collar.", "Mix new food with the old for about a week.", "Choose toys too big to swallow, and throw broken ones away.", "Ask a vet before you give any medicine or supplement."],
    guides: ["safe-online-shopping-bangladesh"],
  },
  office: {
    description: "Shop office supplies online in Bangladesh: stationery, desk accessories, printers and ink from many sellers. Pay by bKash, Nagad or cash on delivery.",
    intro: "For ink and refills the model number decides everything. For the rest, buying a pack usually costs less per piece.",
    tips: ["Match the ink or toner code with the one printed on your cartridge.", "Compare the price per piece, not per pack.", "Check the paper weight: 80 gsm suits most printing.", "Measure your desk before you order a stand or an organiser."],
    guides: ["safe-online-shopping-bangladesh"],
  },
};
