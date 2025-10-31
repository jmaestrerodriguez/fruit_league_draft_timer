const defaultProfiles = {
    // To Do: paper magic standards
    // source: https://blogs.magicjudges.org/rules/mtr-appendix-b/

    // Fruit League Standards
    // Loosely based on Arena Premier Draft config
    fruitLeagueCubePod1: {
        totalPacks: 3,
        picksPerPack: 15,
        firstPickTime: 70,
        pickDecrement: 5,
        firstDeckReviewTime: 60,
        deckReviewIncrement: 30,
        openPackTime: 10,
        countCardsTime: 5,
        passPackTime: 5
    },
    // for testing purposes
    testConfigPhases: {
        totalPacks: 3,
        picksPerPack: 2,
        firstPickTime: 2,
        pickDecrement: 1,
        firstDeckReviewTime: 2,
        deckReviewIncrement: 1,
        openPackTime: 2,
        countCardsTime: 2,
        passPackTime: 2
    },
    testConfigAlerts: {
        totalPacks: 3,
        picksPerPack: 2,
        firstPickTime: 7,
        pickDecrement: 0,
        firstDeckReviewTime: 4,
        deckReviewIncrement: 0,
        openPackTime: 2,
        countCardsTime: 2,
        passPackTime: 2
    },
};