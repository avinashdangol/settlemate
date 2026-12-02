from PIL import Image, ImageDraw
d='/mnt/project-files/settlemate-code/'
def rr(im, r):
    im=im.convert('RGBA'); m=Image.new('L',im.size,0)
    ImageDraw.Draw(m).rounded_rectangle((0,0,im.size[0]-1,im.size[1]-1),r,fill=255)
    im.putalpha(m); return im
def save(im,name,maxw=2000,r=24):
    w,h=im.size
    if w>maxw: im=im.resize((maxw,int(h*maxw/w)),Image.LANCZOS)
    rr(im,r).save('img/'+name+'.png'); print(name,im.size)
L=Image.open(d+'phase1-landing-desktop.png')
save(L.crop((0,0,1440,820)),'hero',1440,18)
save(L.crop((766,145,1328,710)),'hero-ill',1124,28)
save(Image.open(d+'phase2-dashboard.png'),'dashboard',1440,18)
save(Image.open(d+'phase2-onboarding.png'),'onboarding',1440,18)
save(Image.open(d+'phase3-case.png').crop((0,0,2880,1800)),'case',2000,24)
c=Image.open(d+'phase3-checklist.png'); save(c.crop((0,132,2880,2250)),'checklist',2000,24)
save(Image.open(d+'phase3-plan.png'),'plan',2000,24)
m=Image.open(d+'phase3-documents-mobile.png'); save(m.crop((0,0,1082,2200)),'docs-mobile',1082,60)
save(L.crop((260,3180,1180,3390)),'langs',920,14)
