export class Inventor {
    constructor(
        name = "Nikola Tesla",
        stats = [1, 1, 1, 1],
        quest = [3, 3, 3, 3],
        questReward = 3
    ) {
        this.name = name;
        this.stats = Inventor.toStats(stats);
        this.quest = Inventor.toStats(quest);
        this.questReward = questReward;
    }

    static toStats([electricity, chemistry, mechanics, math]) {
        return { electricity, chemistry, mechanics, math };
    }
}

export default Inventor;