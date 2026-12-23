/** What each demonstration says and when. Pure data: the panel, the 3D and the tests read the same script. */
export interface Step { at: number; name: string; text: string; tools: string[] }
export interface Script { seconds: number; steps: Step[] }

export const SCRIPT: Record<string, Script> = {
  'making-quarry': { seconds: 58, steps: [
    { at: 0, name: 'Read the stone', text: 'Every rock has a direction in which it would rather part. The splitter looks for it, snaps an inked string along it, and has a straight line to follow.', tools: ['Inked string'] },
    { at: 0.13, name: 'Cut the holes', text: 'A steel drill is struck, turned a little, and struck again. A row of short holes, a hand’s width or two apart, is enough: they only have to tell the crack where to go.', tools: ['Hand drill', 'Hammer'] },
    { at: 0.38, name: 'Set the wedges', text: 'Into each hole go two half-round shims, called feathers, and between them a wedge. The shims face the two sides that are to move apart.', tools: ['Feathers', 'Wedges'] },
    { at: 0.5, name: 'Strike in turn', text: 'One light blow on each wedge, along the row and back to the start. No wedge gets ahead of the others. As they tighten the note rises to a clear ring.', tools: ['Hammer'] },
    { at: 0.7, name: 'Let it work', text: 'Then comes a wait of some minutes. The stone gives by itself: the crack runs from hole to hole, and down through the rock.', tools: ['Patience'] },
    { at: 0.8, name: 'The block parts', text: 'The rock opens along the line. Inside is a face nobody has ever seen, with half of every hole left along its edge. Rows of these marks can be seen in old quarries.', tools: ['Crowbar'] },
  ] },
  'making-figure': { seconds: 74, steps: [
    { at: 0, name: 'Draw on the block', text: 'A squared block, and on its faces the outline of what is inside. From here on nothing can be added, so the drawing is made with care, and made again each time it is cut away.', tools: ['Red ochre', 'Square', 'Rule'] },
    { at: 0.12, name: 'Rough it out', text: 'The corners go first. A heavy point, driven hard, breaks off everything far from the figure and leaves a few big planes: a head, a body, a base.', tools: ['Punch', 'Heavy hammer'] },
    { at: 0.33, name: 'Close in with the point', text: 'Smaller blows, set nearer together. The planes multiply and turn round the form. The point leaves furrows, and the furrows show the carver how the surface runs.', tools: ['Point chisel', 'Hammer'] },
    { at: 0.52, name: 'Model with the claw', text: 'The claw has teeth. It takes little, and leaves a skin of fine parallel lines about a finger’s breadth from the finished surface.', tools: ['Claw chisel', 'Mallet'] },
    { at: 0.68, name: 'Finish with the flat', text: 'The flat chisel cuts the lines away. Now the folds of the robe, the fingers and the face arrive, each at its true depth.', tools: ['Flat chisel', 'Mallet'] },
    { at: 0.83, name: 'Rub it down', text: 'No more chisels. Gritty stone and water, coarse and then fine, go round and round until the chalky bloom of the tools is gone and the colour of the stone comes up.', tools: ['Abrasive stones', 'Water'] },
    { at: 0.95, name: 'The figure', text: 'Nothing was added. The shape was made only by taking away.', tools: [] },
  ] },
  'making-jali': { seconds: 62, steps: [
    { at: 0, name: 'Draw the circles', text: 'The pattern begins with a pair of compasses. Equal circles, each overlapping its neighbours, divide the slab without any measuring.', tools: ['Compasses'] },
    { at: 0.15, name: 'Join the crossings', text: 'Straight lines through the places where the circles meet give six-pointed stars. The circles have done their work and can be forgotten.', tools: ['Straight edge', 'Scriber'] },
    { at: 0.28, name: 'Drill', text: 'One hole through the middle of every star and every lozenge, turned with a bow. Each hole gives the chisel somewhere to break towards.', tools: ['Bow drill'] },
    { at: 0.46, name: 'Open the cells', text: 'Each opening is cut outwards to its line, a little at a time and never by force. The bars that stay hold one another up, and one careless blow could cost the whole slab.', tools: ['Small chisel', 'Mallet'] },
    { at: 0.68, name: 'Bevel the edges', text: 'The edges are cut back at a slant, then filed. From the front the bars now look thinner than they are, and light slides round them.', tools: ['Flat chisel', 'File'] },
    { at: 0.86, name: 'Stand it in the light', text: 'Set upright in a window, the screen gives shade, lets air pass, and lays its pattern on the floor.', tools: ['Sun'] },
  ] },
  'making-lathe': { seconds: 60, steps: [
    { at: 0, name: 'Fix the stone', text: 'A block of soft, even stone is hewn roughly round and fixed to the lathe with pitch. Here a great wheel spins it by a cord, as wood turners once did; how the old stone turners drove theirs is less certain.', tools: ['Pitch', 'Great wheel'] },
    { at: 0.12, name: 'Make it run true', text: 'At first it knocks at every turn. The iron, held firm on its rest, touches only the high places, until there are none left.', tools: ['Iron turning bar'] },
    { at: 0.28, name: 'Cut the outside', text: 'Foot, belly, shoulder, neck. The stone brings the curve round to the tool, and the hand has only to move along it.', tools: ['Turning bar', 'Rest'] },
    { at: 0.47, name: 'Hollow it', text: 'With the outside cut, a longer iron goes in at the mouth and works down towards the foot. It cannot be seen, only felt, and a wall cut too thin cannot be thickened.', tools: ['Long iron'] },
    { at: 0.66, name: 'Cut the bands', text: 'The corner of the tool, held still for a moment, leaves a perfect ring.', tools: ['Pointed bar'] },
    { at: 0.78, name: 'Polish as it turns', text: 'Fine grit and water are pressed against the moving stone. The wheel does the rubbing, and the shine comes up all round at once.', tools: ['Fine grit', 'Water'] },
    { at: 0.9, name: 'Set it down', text: 'Cut from the lathe and stood on its foot: one stone, open at the top, the same all the way round.', tools: [] },
  ] },
  'making-inlay': { seconds: 72, steps: [
    { at: 0, name: 'Wash and draw', text: 'In Agra this work is called parchin kari, or pachchikari. The white marble is washed with red earth, or with henna, so that a scratched line shows up white. Then the design goes on with a sharp point.', tools: ['Red earth', 'Steel scriber'] },
    { at: 0.14, name: 'Slice the stones', text: 'Carnelian, lapis lazuli, jade and jasper are held in a clamp and sawn into thin slices. The saw shown here is a bow strung with wire, as in the workshops of Florence. Grit and water on the wire do the cutting, and it is slow.', tools: ['Wire bow', 'Grit and water'] },
    { at: 0.29, name: 'Grind each petal', text: 'Every piece is held in the fingertips against an emery wheel until it matches its place in the drawing. The older wheel is turned by hand, with a leather band on a rod of cane.', tools: ['Grinding wheel'] },
    { at: 0.42, name: 'Cut the beds', text: 'Inside the scratched lines the marble is cut down by a couple of millimetres. The walls stay upright and the floor stays flat.', tools: ['Fine chisel', 'Small hammer'] },
    { at: 0.56, name: 'Set the pieces', text: 'A little glue, and each piece is pressed into its own bed. Workshops in Agra keep the recipe of their glue to themselves. A piece that does not fit goes back to the wheel.', tools: ['Paste', 'Tweezers'] },
    { at: 0.76, name: 'Grind it flush', text: 'A flat stone and water go over everything. The red wash disappears, and marble and flowers become one surface. More than forty kinds of stone have been named in the inlay of the Taj Mahal.', tools: ['Flat rubbing stone', 'Water'] },
    { at: 0.88, name: 'Polish', text: 'Finer and finer powder, then wax, until the stones hold the light of the room.', tools: ['Polishing powder', 'Wax'] },
  ] },
  'making-gold': { seconds: 60, steps: [
    { at: 0, name: 'A cup of jade', text: 'Pale jade, already ground and polished, shown here larger than life. Goldsmiths of the Mughal court set jade like this with gold and gems. A thumb ring of about 1650 in the Victoria and Albert Museum in London is one that survives.', tools: [] },
    { at: 0.08, name: 'Draw the pattern', text: 'A running stem, leaves, and a ring of flowers. Whatever is to be gold or gem gets its own outline.', tools: ['Brush'] },
    { at: 0.235, name: 'Cut the beds', text: 'Inside the lines the jade is cut away: a groove for every line, a shallow bed for every stone. The hand tool here stands in for the real ones, which are not shown.', tools: ['Cutting point'] },
    { at: 0.455, name: 'Lay the wire', text: 'Fine gold wire is pressed into the grooves. The gold is so pure, and so soft, that it takes the shape of the stone.', tools: ['Gold wire', 'Tweezers'] },
    { at: 0.635, name: 'Set the gems', text: 'Rubies for petals, emeralds for leaves. Thin strips of refined gold, called kundan, are packed round each gem until it sits fast in the jade.', tools: ['Rubies', 'Emeralds', 'Gold foil'] },
    { at: 0.83, name: 'Burnish', text: 'The gold is rubbed smooth and bright with a polished stone.', tools: ['Burnisher'] },
    { at: 0.95, name: 'Gold, gem and jade', text: 'The museum drew this cup after the technique. It is not a copy of any one object.', tools: [] },
  ] },
}
/** Which step t falls in. */
export const stepAt = (steps: { at: number }[], t: number) => { let k = 0; for (let i = 0; i < steps.length; i++) if (t >= steps[i].at - 1e-6) k = i; return k }
/** The last moment of a step: what is shown when nothing may move. */
export const stepEnd = (steps: { at: number }[], k: number) => (k + 1 < steps.length ? steps[k + 1].at - 1e-4 : 1)
