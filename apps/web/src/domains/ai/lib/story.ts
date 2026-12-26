/** The whole training text of the site's little language model. Written for this site. */
export const STORY = `
the old lighthouse stood on a hill above the sea . every evening the keeper climbed the stairs and lit the lamp . the lamp turned slowly and the light went out over the dark water . the ships saw the light and the ships came home .
one night the lamp went out . the keeper climbed the stairs and looked at the lamp . the lamp was cold and the sea was dark . the keeper had no oil and the keeper had no time . a small ship was coming home and the small ship could not see the hill .
the keeper ran down to the village . the village was asleep . the keeper rang the old bell and the people woke up . the people came out with candles . every child had a candle and every fisherman had a candle . the people climbed the hill and stood above the sea .
the small ship saw the candles . the light was small but the light was enough . the ship turned slowly and the ship came home . the captain climbed the hill and thanked the people . the people went home and the village was asleep again .
in the morning the captain came back with oil . the keeper lit the lamp and the lamp turned slowly . every evening the people looked at the hill . every evening the light went out over the dark water . and every year the people climbed the hill with candles and stood above the sea .
the captain bought a small house in the village . the captain had a dog and the dog was old . every morning the dog ran down to the sea and every evening the dog came home . the children looked at the dog and the dog looked at the ships .
one winter the sea was cold and the wind was strong . the fisherman came home with no fish . the keeper had bread and the captain had soup . the people came to the old lighthouse and the people ate the soup . the wind was strong but the lighthouse was warm .
the keeper was old and the stairs were long . a small girl climbed the stairs every evening . the girl looked at the lamp and the girl asked about the light . the keeper thanked the girl . one evening the girl lit the lamp and the light went out over the dark water .
`.trim();
export const words = (text: string) => text.toLowerCase().match(/[a-z']+|[.?!,:]/g) ?? [];

/** Questions with answers: what an assistant is tuned on, after it has read the story. */
export const LESSONS_QA = `
question : who lit the lamp ? answer : the keeper lit the lamp . done .
question : who had a dog ? answer : the captain had a dog . done .
question : where was the lighthouse ? answer : on a hill above the sea . done .
question : where was the village ? answer : down by the sea . done .
question : who rang the bell ? answer : the keeper rang the old bell . done .
question : who climbed the stairs ? answer : the keeper and a small girl . done .
question : what did the people bring ? answer : the people came out with candles . done .
question : what did the captain bring ? answer : the captain came back with oil . done .
`.trim();
