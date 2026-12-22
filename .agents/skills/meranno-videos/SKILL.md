---
name: meranno-videos
description: Criar, alterar, sonorizar, narrar e entregar vídeos de divulgação da Meranno (Reels 1080x1920, 16 s, motion design 3D, tipografia cinética, problema e depois solução). Use sempre que alguém pedir vídeo, Reels, anúncio, animação, troca de trilha, narração ou ajuste de um vídeo ao ritmo de uma música para a Meranno.
---

# Vídeos da Meranno

Cada vídeo é código: `quadro(n)` calcula o quadro `n` só pelo número dele. Não há relógio, gravação de tela nem IA de vídeo. Por isso dá para mudar uma frase, uma cor ou um corte e renderizar de novo com o resto idêntico.

## Começar

1. `bash montar.sh ~/meranno-videos` cria a pasta de trabalho com código, imagens, sons e o three.js.
2. Leia `referencias/estilo.md` (o que o Breno aprovou e reprovou) e `referencias/receitas.md` (como cada efeito é feito) antes de escrever cena.
3. Copie o vídeo mais parecido (`v2/videoN.js`) para `videoM.js` e troque as cenas.

## Fluxo

1. **Roteiro**: problema nos primeiros 2 a 4 s, virada, solução, prova, assinatura. Uma ideia por vídeo. Escreva a tabela de tempos com os cortes em múltiplos de 0,5 s (120 BPM).
2. **Prévia**: `node lista.js M folha 30,120,240,480 x x 1` gera uma folha com esses quadros (0 a 959). Olhe toda cena no começo, no meio e na passagem para a seguinte.
3. **Imagem**: `echo M >> fila.txt; bash fila.sh` em segundo plano. Sem placa de vídeo e com 4 núcleos leva de 12 a 35 minutos por vídeo, e mais de uma hora com muita gente na tela (vídeo 5). `fila.sh` espera novos pedidos até ler uma linha `fim`. Trabalho em segundo plano do Claude Code para em 2 horas, então passe poucos vídeos por vez. Não edite `videoM.js`, `motor.js`, `comum.js` nem `cenas.js` enquanto ele renderiza.
4. **Som**: acrescente `if V==M:` em `som2.py` com um som real para cada movimento e rode `python3 som2.py M`.
5. **Voz** (opcional): frases e janelas em `voz/falas.json`, depois `gera.py` e, com o vídeo já fechado, `bash so_voz.sh M`. Veja `referencias/som-e-voz.md`.
6. **Fechar**: `bash fecha.sh M` gera em `final/` as versões com trilha, só com efeitos e com voz.
7. **Conferir**: `bash valida.sh` (960 quadros, 16 s, zero erros), a folha do vídeo pronto e o volume perto de -14 LUFS.
8. **Música famosa**: `bash ritmo.sh M 125 musica.mp3 12.5` ajusta a velocidade para 125 BPM e começa a música no segundo 12,5. Sem arquivo de música, sai a versão muda de trilha já no ritmo, pronta para receber a música no Instagram.

## Regras

- Nunca rode dois comandos que escrevem o mesmo arquivo em `final/`: já corrompeu um vídeo.
- Para corrigir um trecho sem refazer tudo: copie para `videoMb.js`, rode `node render2.js Mb video 160 320` (múltiplos de 40) e troque os pedaços `pM_4` a `pM_7` pelos `pMb_0` a `pMb_3` antes de juntar com `lM.txt`.
- Não embuta gravação famosa em vídeo de divulgação sem licença. O caminho é entregar no ritmo e o Breno pôr a música pelo próprio Instagram.
- Não use nomes, rostos ou marcas de terceiros nas estampas novas.
- Pessoas reais: só as fotos do site, no lugar onde foram tiradas. Não troque o lugar nem o corpo de ninguém.
- Diga na entrega o que é real e o que é encenação (por exemplo, "tempo acelerado" quando a IA desenha).
