const Era = {
    prehistory: 1,
    anquity: 2,
    medieval: 3,
    modern: 4,
    present: 5,
    future: 6
}

class Invention {
    constructor(name = "fire", era = Era.prehistory, requirements = [1, 1, 1, 1]) {
        this.name = name.toLowerCase();
        this.era = era;
        this.requirements = requirements;
    }
}

export default Invention;