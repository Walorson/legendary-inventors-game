export const Era = {
    prehistory: 1,
    anquity: 2,
    medieval: 3,
    modern: 4,
    present: 5,
    future: 6
}

export class Invention {
    constructor(name = "fire", era = Era.prehistory, requirements = [1, 1, 1, 1]) {
        this.name = name.toLowerCase();
        this.id = this.name; // identyfikator
        this.era = era;
        this.requirements = requirements;
    }
}