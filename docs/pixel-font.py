"""Generate the original AISec Pixel 5x7 display font as a base64 WOFF.
Requires fonttools to run (only for font regeneration, not the website).
"""
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from io import BytesIO
from base64 import b64encode
patterns={
'A':'01110 10001 10001 11111 10001 10001 10001',
'B':'11110 10001 10001 11110 10001 10001 11110',
'C':'01111 10000 10000 10000 10000 10000 01111',
'D':'11110 10001 10001 10001 10001 10001 11110',
'E':'11111 10000 10000 11110 10000 10000 11111',
'F':'11111 10000 10000 11110 10000 10000 10000',
'G':'01111 10000 10000 10111 10001 10001 01111',
'H':'10001 10001 10001 11111 10001 10001 10001',
'I':'111 010 010 010 010 010 111',
'J':'00111 00010 00010 00010 10010 10010 01100',
'K':'10001 10010 10100 11000 10100 10010 10001',
'L':'10000 10000 10000 10000 10000 10000 11111',
'M':'10001 11011 10101 10101 10001 10001 10001',
'N':'10001 11001 11001 10101 10011 10011 10001',
'O':'01110 10001 10001 10001 10001 10001 01110',
'P':'11110 10001 10001 11110 10000 10000 10000',
'Q':'01110 10001 10001 10001 10101 10010 01101',
'R':'11110 10001 10001 11110 10100 10010 10001',
'S':'01111 10000 10000 01110 00001 00001 11110',
'T':'11111 00100 00100 00100 00100 00100 00100',
'U':'10001 10001 10001 10001 10001 10001 01110',
'V':'10001 10001 10001 10001 10001 01010 00100',
'W':'10001 10001 10001 10101 10101 11011 10001',
'X':'10001 10001 01010 00100 01010 10001 10001',
'Y':'10001 10001 01010 00100 00100 00100 00100',
'Z':'11111 00001 00010 00100 01000 10000 11111',
'0':'01110 10001 10011 10101 11001 10001 01110',
'1':'00100 01100 00100 00100 00100 00100 01110',
'2':'01110 10001 00001 00010 00100 01000 11111',
'3':'11110 00001 00001 01110 00001 00001 11110',
'4':'00010 00110 01010 10010 11111 00010 00010',
'5':'11111 10000 10000 11110 00001 00001 11110',
'6':'01110 10000 10000 11110 10001 10001 01110',
'7':'11111 00001 00010 00100 01000 01000 01000',
'8':'01110 10001 10001 01110 10001 10001 01110',
'9':'01110 10001 10001 01111 00001 00001 01110',
'.':'00 00 00 00 00 11 11',':':'00 11 11 00 11 11 00',
'-':'000 000 000 111 000 000 000','/':'00001 00010 00010 00100 01000 01000 10000',
'·':'00 00 00 11 11 00 00','◆':'0001000 0011100 0111110 1111111 0111110 0011100 0001000',
' ':'000 000 000 000 000 000 000','?':'01110 10001 00001 00010 00100 00000 00100',
}
glyphs={};metrics={};cmap={}
def shape(name,rows):
    pen=TTGlyphPen(None)
    # Continuous horizontal runs create crisp, square-edged glyphs.
    rows=rows.split()
    for y,row in enumerate(rows):
        x=0
        while x<len(row):
            if row[x]=='0':x+=1;continue
            end=x+1
            while end<len(row) and row[end]=='1':end+=1
            a,b=x*100+40,end*100+40
            lo,hi=(6-y)*100,(7-y)*100
            pen.moveTo((a,lo));pen.lineTo((a,hi));pen.lineTo((b,hi));pen.lineTo((b,lo));pen.closePath()
            x=end
    glyphs[name]=pen.glyph()
    metrics[name]=(len(rows[0])*100+140,40 if any('1' in row for row in rows) else 0)
shape('.notdef',patterns['?'])
for char,pat in patterns.items():
    name=f'uni{ord(char):04X}'
    shape(name,pat);cmap[ord(char)]=name
    if char.isalpha():cmap[ord(char.lower())]=name
fb=FontBuilder(1000,isTTF=True)
fb.setupGlyphOrder(list(glyphs));fb.setupCharacterMap(cmap);fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics(metrics);fb.setupHorizontalHeader(ascent=850,descent=-150)
fb.setupNameTable({'familyName':'AISec Pixel','styleName':'Regular','uniqueFontIdentifier':'AISecPixel-1.0','fullName':'AISec Pixel Regular','psName':'AISecPixel-Regular','version':'Version 1.0'})
fb.setupOS2(sTypoAscender=850,sTypoDescender=-150,usWinAscent=850,usWinDescent=150)
fb.setupPost();fb.setupMaxp()
fb.font.flavor='woff';out=BytesIO();fb.font.save(out)
print(b64encode(out.getvalue()).decode())
