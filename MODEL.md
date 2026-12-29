# The model

The page is a small simulation: two cats and a few room things, stepped 24 times a second. Every piece of state is
an enum (a frozen object with a `kind`), and the only way to change one is a named transition that takes the variant
it starts from and returns the next. A transition that doesn't exist for a variant has nothing to call. Everything
else (screen position, shadow, what covers her, which spots are taken, who Matic carries) is computed, never stored.

Written as Rust for clarity. In the site these are TypeScript unions tagged by `kind`.

## A cat

```rust
enum Cat {
    OnHerOwn { place: Place, doing: Doing, petting: Option<Petting> },   // petting never while Jumping
    Carried(Carry),                                                     // no place, no act
}
enum Place {
    Floor { across, depth },
    Spot  { spot: SpotId, off },                  // off: a few pixels of shuffle on the seat
    Jumping { from: Floor | Spot, to: SpotId | Floor, at, over, shadow },
}
enum Doing {
    Alone(Act),                                   // plan, name, target, reserved spots; survives changes of place
    Together(Interaction),
}
struct Stance { heading, drawing }                // one heading; mirror, view and tail side are derived
```

- **`Jumping`** is one state for every jump: up, down, toward or away come from comparing `from` and `to`. She lands at
  the `to` she took off with. `at` is where the clip has her at its current step: each jump is a drawn clip with paws
  pinned to marks, so progress is "step N of clip X", not a number from 0 to 1.
- **`Carried`** sits at the top, so a carried cat has no place or act that could contradict the carrier.
- **Petting** is a pause over what she's doing. It lives inside `OnHerOwn` and a jump drops it, so a carried or
  jumping cat cannot be petted.

### Transitions

```rust
// place
move_to(Floor | Spot | Jumping, x, y) -> same kind      // walk, shuffle, fly
leap(Floor | Spot, to) -> Jumping
take_off(Jumping, shadow_row) -> Jumping                // leaves the ground: from here she casts a floor shadow
land(Jumping) -> Floor | Spot                           // always the jump's own `to`
step_into(Floor, spot) -> Spot                          // the litter robot: walked into, no jump
step_out(Spot) -> Floor
// carried
carried_by(Jumping, ride) -> Carried                    // lands on Matic's lid
carried_by(any, swallow) -> Carried                     // the octopus takes her from anywhere
set_down(Carried) -> OnHerOwn { Jumping to the floor }  // hops off or is spat out, and must land
// doing
begin(plan, name) -> Alone                              // replaces the act whole
join(Alone, interaction) -> Together
end(Interaction) -> every participant Alone, in one step
pet(OnHerOwn not Jumping)                               // nothing happens for Carried or Jumping
// outside the table
start_at(any, spot | floor, x, y) -> OnHerOwn           // a Debug action starts her afresh; a room change puts her on
                                                        // the same spot, or the floor if the new room lacks it
```

Transitions today's behavior needed beyond the first table: `step_into` / `step_out`; a floor-to-floor `leap` (the
pounce); `take_off` (the crouch before a jump is still on the ground); the hop onto Matic's lid before `carried_by`.

## Things two parties share, stored once

```rust
enum Interaction {
    Cuddle { sleeper: CatId, joiner: CatId, stage },    // only in the tree basket
    Greet  { caller: CatId, greeted: CatId, stage },
    Chase  { chaser: CatId, runner: CatId, stage },
}
enum Carry {
    Ride    { rider: CatId, stage },                    // one rider
    Swallow { prey: [CatId; 2], stage },                // always both cats
}
```

Each kind has one constructor that takes its participants in their roles, so an invalid pairing can't be written.
The cats, Matic and the octopus point at the shared value. One-way effects (smacking the monitor, watching Matic
pass) are plain transitions on the thing, not interactions.

## Room things: one small machine each

```rust
enum Monitor { Slideshow, Birds { left }, Off { since, lasts } }
enum Printer { Fine, Tangled { since, lasts } }
enum Lamp    { Follows, SetOn, SetOff, Knocked { under: Follows | SetOn } }
enum Octopus { Resting, Swallowing { swallow, plan } }
enum Matic   { Docked, Cleaning { ..Out }, Carrying { ..Out, rider, seat_view, wobble } }
struct Out   { x, y, facing: Right | Toward | Left | Away, turning, dip, travel, touching }
struct Screen { seconds, bird_age, crabs: [bool] }      // the monitor's own clock and each round's crab roll

play_birds(Slideshow) -> Birds      smack(Slideshow | Birds) -> Off      after(Monitor, dt) -> Monitor
tangle(Fine) -> Tangled             after(Printer, dt) -> Printer
set(Lamp, on) -> SetOn | SetOff     knock(Follows | SetOn | Knocked) -> Knocked     unknock(Knocked) -> under
at_dawn_or_dusk(Lamp) -> Follows, or Knocked { under: Follows }
```

A cat sitting on the plush is not an octopus state: it is already "a cat whose spot is the plush", and storing it
again would let the two disagree.

Matic drives only left, right, toward us or away: its route is straight legs with square corners, and it turns on
the spot at each. `facing` has four values, so a diagonal heading can't be written; `turning` is the in-between
frame of a turn, and it never moves while turning. Docked, it has no position, because the dock is the room's.

The monitor's place in its slideshow is `Screen.seconds`, which stops while the birds play, so the logos carry on
where they stopped.

## The picture is a function of the state

```rust
update(state, dt, presses)      // the only writer; the only reader of dice
render(state, room)             // reads the state and the room's fixed layout, nothing else
```

The state is both cats and the sky: hour and light, monitor, printer, lamp, octopus, Matic, the screen, the seconds
each dance-pad arrow stays lit, and the scene's age. The picture reads no clock and no dice and writes nothing back.
The visitor's fingers and keys reach the scene as `presses { held, tapped }`, an argument to `update`.

Where the furniture stands is not state: it is the frozen room value, chosen by room name.

How far a script has got (which frame of a jump, which leg of Matic's route) lives in the script. Matic's script
keeps its working in a private record and writes the `Matic` value to the sky after every change; the picture sees
only that value. The picture's own caches (which pixels are already on the canvas) are not state either.

## The room

```rust
struct Room { floor, spots: Map<SpotId, Spot>, furniture, lights }      // one frozen value per room size
struct Spot { at, depth, from: Option<SpotId>, foot, faces, hop }       // `from` is the link she jumps from
```

Spots and their `from` links are the navigation graph: a route is the chain of links between two spots, so it can
only be made of jumps that exist. A room without a desk has no desk spots, so nothing can choose them.

## Moves

A jump seen from behind or in front is a clip in one table (`gather`, `push`, `air`, `land`) played by one player.
Walking and running stay procedural: they are driven by distance covered, and frame tables would add more than they
remove.

## Time

Two clocks. The simulation runs in fixed steps of 1/24 s from an accumulator, separate from drawing, with catch-up
after a hidden tab capped at 0.2 s; gadget timers count those steps. The time of day is the hour in Berkeley (the
`America/Los_Angeles` zone) with sunrise and sunset computed for Berkeley, or `?hour=`; it gives one phase that the
page colors, the room picture and the cats' light all read.

## Where it lives

| What | File |
|---|---|
| The types above | `src/scene/types.ts` |
| A cat's body, stance and doing, and their transitions | `src/scene/cat/cat.ts`, `src/scene/cat/whereabouts.ts`, `src/scene/cat/stance.ts` |
| Monitor, printer and lamp | `src/scene/room/gadgets.ts` |
| Matic and its ride; the octopus and its swallow | `src/scene/matic/`, `src/scene/octopus/hop.ts`, `src/scene/octopus/swallow.ts` |
| Rooms, spots and links | `src/scene/room/layout.ts`, `src/scene/room/light.ts` |
| Reusable moves (walk, turn, jump clips), independent of the apartment | `src/scene/cat/moves.ts` |
| The page's handle on the scene | `src/scene/stage.ts` (`startCats`) |

The page has no global. `src/page/home.ts` starts the scene and passes the handle to what needs it; the Debug panel
(`src/dev/debug.ts`, dev only) prints these values as they are and calls these transitions.

## What the types don't rule out

- **A transition asked of the wrong place.** The place changes are not on the `Cat` an act receives; only the whole
  movements (the jump players, the octopus hop, Matic's mount and dismount, the swallow, the litter robot) ask for
  them. Inside those few, a change asked of the wrong place still compiles, and throws when run.
- **Dice in update.** `Math.random` is called directly by the acts and by the screen's crab roll, not passed in, so
  `update` is not a pure function of its arguments; only `render` is.
- **Interaction stages.** A greeting or chase is one shared value with `caller`, `called` and `joined`; a cuddle has
  `sleeper` and `joiner`. The steps inside each are still a script per cat.
- **Matic's working record.** The `Matic` value in the sky is written from the script's private record, so the
  record itself can hold combinations the value can't (a rider with no seat turn, say).
- **Art.** Sprites and room drawings are unchecked data (`@ts-nocheck` on the pure drawing files).

## Intended differences from the old page

Each is a place where the old state contradicted itself. The new model has no way to hold the contradiction.

1. **Shadow row left behind.** A jump cut short (Debug action, the octopus) left its shadow row on the cat, and later
   jumps drew their shadow there. The row now belongs to the jump and goes when it ends.
2. **Spots kept after a swallow.** A swallowed cat kept the spots reserved for what she had been doing. Her act is
   now replaced whole.
3. **`perch` without a claim.** A cat could sit on a spot that her `claims` list omitted. Taken spots are now derived
   from where she is plus what her act has reserved.
4. **Stale stride.** After some walks the last stride and bearing survived into the next act, so for one frame her
   paws were drawn as still planted. The stride now belongs to the walking stance.
5. **Berkeley.** Sunrise and sunset were computed for San Jose; they are now computed for Berkeley, a minute or two
   different.
6. **Matic's route.** It curved and drove diagonally; it now drives in four directions with square corners.
7. **Crab rolls.** A slideshow round rolled for its crab when first drawn; it now rolls when the slideshow reaches it.
8. **Egg without its furniture.** `?egg=computer` or `?egg=printer` in a room too small for the desk or printer threw
   an error. The trick is now skipped there.
