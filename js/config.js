const defaultProfiles = {
    // source: https://blogs.magicjudges.org/rules/mtr-appendix-b/
    // Not exactly the same config 
    wizardsStandard: {
        totalPacks: 3,
        picksPerPack: 15,
        firstPickTime: 60,
        pickDecrement: 5,
        firstDeckReviewTime: 60,
        deckReviewIncrement: 30
    },
    // for testing purposes
    testConfig: {
        totalPacks: 3,
        picksPerPack: 2,
        firstPickTime: 2,
        pickDecrement: 1,
        firstDeckReviewTime: 2,
        deckReviewIncrement: 1
    },
};