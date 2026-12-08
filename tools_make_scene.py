import re
dr=open('/home/claude/out/dry-river/satie/scene.satie').read()
def block(head):
    i=dr.index(head);j=dr.find('\n\n',i);return dr[i:j if j>0 else None]
def on(old,new,**edit):
    b=block('on '+old+' ');b=b.replace('on '+old+' ','on '+new+' ',1)
    b=re.sub(r'source_id \S+','source_id '+new+'_sound',b)
    for k,v in edit.items():b=re.sub(rf'\n    {k} [^\n]*',f'\n    {k} {v}',b)
    return b
gens='\n\n'.join(block('gen '+g) for g in ['warm_grass_breeze','dry_reed_ticks','meadow_insects'])
header='''# Niwa: a raked gravel garden, a koi pond, stone lanterns, a bell and a tea house.
# Every recording below was made with Satie for Dry River; the descriptions are kept word for word so each one resolves to its recording.
# New garden sounds still to generate in Satie are listed in to-generate.satie.
world A raked gravel garden with a koi pond, stone lanterns and a small tea house
  seed 1
  size 24
  terrain relief 0 roughness 0
  ground dirt weight 1
  ground mud weight 0.5
  ground stone weight 0.5
  ground water weight 0.5
  ground wood weight 0.5
  ground other:clay_tile weight 0.5
  ground metal weight 0.5
  ground glass weight 0.5
  ground grass weight 0.5
  fixture pond koi pond size 5x0.6x3.5 material dark water over stones at 4.3,-3.6
  fixture spring bamboo spout size 0.6x1x0.6 material bamboo and stone at 5.9,-4.7
  fixture teahouse tea house size 3.4x3.2x3.4 material wood posts, paper screens, tatami at -5.4,2.6
  fixture bamboo bamboo grove size 10x8x6 material bamboo porous 1 at -12.7,4.4
  fixture garden raked gravel garden size 6x0.3x5 material gravel at -3.5,-5.6
  fixture moss moss garden size 18x0.5x18 material moss porous 1 at -0.5,-2.2
  fixture distant_pine pine tree size 3x8x3 material wood porous 1 at 9.6,-11
  weather rain 0 wind 0.3 fog 0
  time 16:30 season autumn temp 14
'''
loops='''2 * loop warm_grass_breeze
    source_id garden_breeze
    source_role ambience
    bed
    move static
    spl 36
    visual none
    randomstart

loop dry_reed_ticks
    source_id bamboo_knocking
    source_role ambience
    radius 6
    at bamboo
    spl 43
    distance_model free_field_v1
    visual sphere

loop meadow_insects
    source_id autumn_insects
    source_role ambience
    radius 9
    at moss
    spl 38
    volume follow garden 0.1to0.65 0to1
    distance_model free_field_v1
    visual sphere

loop gentle-shallow-brook-flowing
    source_id bamboo_spring
    source_role ambience
    radius 0.35
    at spring
    spl 53
    volume follow water_flow 0to1 0to1
    distance_model free_field_v1
    visual sphere

loop fireplace-fire-crackling
    source_id tea_hearth
    source_role ambience
    radius 0.4
    at teahouse inside
    spl 50
    volume follow hearth 0.999to1 0to1
    distance_model free_field_v1
    occlusion 0.3
    visual sphere

entity grove_bird
    at bamboo
    count 1
    body {"parts":[{"shape":"ellipsoid","size":[0.07,0.09,0.15],"at":[0,0.08,0]},{"shape":"ellipsoid","size":[0.055,0.055,0.06],"at":[0,0.135,0.045]}]}
    dwell 80to180
    relocate 1to4
    move fly
    speed 2to4
    call 0.3
    callers 1
    gap 12to28
    voices 1

        oneshot forest-bird-call-2 every 16to36
            source_id grove_bird_song
            spl 63
            volume follow garden 0.35to0.8 0to1
            distance_model free_field_v1
            visual sphere
endentity

entity pine_bird
    at distant_pine top
    count 1
    body {"parts":[{"shape":"ellipsoid","size":[0.07,0.09,0.15],"at":[0,0.08,0]},{"shape":"ellipsoid","size":[0.055,0.055,0.06],"at":[0,0.135,0.045]}]}
    call 0.4
    callers 1
    gap 14to30
    voices 1

        oneshot forest-bird-call-2 every 20to42
            source_id pine_bird_song
            spl 66
            volume follow garden 0.5to1 0to1
            distance_model free_field_v1
            visual sphere
endentity

soundscape garden
  label Autumn garden
  share an open walled garden of moss, raked gravel and a koi pond, with a small tea house open to it
  kind open
  objects pond spring teahouse bamboo garden moss distant_pine
  why One continuous outdoor listening space; the tea house is open on its garden side, so its sounds carry out.

soundscape everywhere
  kind world
'''
events='\n\n'.join([
 on('river_source','water_wake'),on('spring_open','basin_fill'),on('drip_land','drip_land'),
 on('piece_land','shishi_knock',spl='58',cooldown='1.5'),
 on('match_light','lantern_light'),on('candle_out','lantern_out'),on('fire_light','hearth_light'),
 on('kettle_clank','kettle_clank'),on('tea_pour','tea_pour'),on('tea_sip','tea_sip'),
 on('cat_purr','cat_purr'),on('cat_meow','cat_meow'),on('cushion_pat','cushion_pat'),
 on('fish_food','koi_food'),on('fish_eat','koi_eat'),on('glass_tap','furin',spl='44'),
 on('clock_chime','rin',spl='52'),on('plant_rustle','leaf_rustle'),on('step','step')])
open('/home/claude/out/niwa/satie/scene.satie','w').write(header+'\n'+gens+'\n\n'+loops+'\n'+events+'\n')
print('written')
