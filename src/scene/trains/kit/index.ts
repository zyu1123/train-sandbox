/**
 * What the rolling stock is put together from. Everything is in model
 * millimetres. In a vehicle's own frame x runs towards its front end, y is up
 * from the rail head and z is across.
 */
export * from './materials'; // the paints of what most vehicles have alike
export * from './car';       // a vehicle in the making, and its lamps
export * from './moving';    // pantographs that come up, and wipers
export * from './pen';       // what the sides and the ends are drawn with
export * from './figures';   // the numbers of coaches and wagons
export * from './body';      // bodies with the same section from end to end
export * from './hull';      // bodies with a shaped nose
export * from './solids';    // outlines, and the solids that are made of them
export * from './gear';      // what hangs under the floor and stands on the roof
export * from './bogies';    // bogies and wheels
export * from './wheels';    // wheels that one can look through
export * from './wagon';     // goods wagons: their sides, their draw gear, and what lies in them
export * from './barrel';    // the barrels of tank wagons
