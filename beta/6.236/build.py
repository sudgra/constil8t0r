from pathlib import Path as P
import re
s=P('index.html').read_text()
def js(m):
 return '<script'+m[1]+'>'+P(m[2]).read_text().replace('</script','<\\/script')+'</script>'
s=re.sub(r'<script([^>]*?) src="([^"]+)"></script>',js,s)
s=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+P(m[1]).read_text()+'</style>',s)
print(len(s),s.count(' src="js/'),s.count('href="css/'))
P('constil8t0R-6.236.html').write_text(s)
