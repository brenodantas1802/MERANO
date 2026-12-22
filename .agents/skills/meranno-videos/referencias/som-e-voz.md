# Som e voz

## Sons reais

- As gravações vêm do conjunto FSD50K, só as marcadas como CC0 (uso livre, sem crédito obrigatório). Estão em `sons/`, com o número original no nome.
- Em `som2.py`, `S(arquivo, tempo, volume, dur, at, pan, pit, rev, inv)` coloca um trecho. `at` é onde começar no arquivo e `inv` toca ao contrário e termina em `tempo`.
- Todo movimento visível ganha um som do próprio objeto: lápis no papel, teclado, rolha, tecido, onda, trave. Nada de bipe sintetizado.
- O som precisa cair no quadro do impacto. Os tempos saem do código da cena.
- `mede.py` mostra onde cada gravação ataca. O volume já é igualado pelo pico e pela média.

## Levada

- `base(lv((tempo, nivel), ...))`: 0 silêncio, 1 leve (violão, chocalho, estalo), 2 cheia (bumbo, palma, baixo, pandeiro).
- Cortar tudo meio segundo antes da virada faz a virada parecer maior.
- São acordes reais de violão de nylon (fá, dó, mi bemol e fá, todos maiores). O vídeo de Paris usa um acordeão real.

## Música famosa

- Sugestão para a marca: "We No Speak Americano", de Yolanda Be Cool e DCUP, perto de 125 BPM. Confirme o BPM antes de ajustar.
- `ritmo.sh` só muda a velocidade do vídeo pronto. Até uns 10% não se percebe. Para uma diferença maior, mude os tempos no código e renderize de novo.

## Voz

- Programa: Chatterbox multilíngue (Resemble AI), na própria máquina, com voz de referência sintética. Nenhuma pessoa real foi imitada.
- Frase curta, falada como conversa: "Bem melhor.", "Meia. De novo."
- Cada frase é transcrita de volta com o faster-whisper. Se o texto não bater, gera de novo.
- A assinatura "Meranno. Crie a sua." precisa de 1,7 s livres, a partir de 14,24 s. Frase final mais longa começa antes de 14,0 s.
- Às vezes a gravação termina com respiro ou clique. `voz.py` corta, e `onda.py "frase"` mostra a força a cada décimo de segundo.
- `refaz.py "frase"` grava quatro tomadas novas em `t/`. `ouve.py arquivo.wav` transcreve com os tempos.
- `voz.py` encaixa a frase na janela, avisa quando fica apertada e abaixa a trilha durante a fala.
- Quem confere aqui mede, não ouve. Peça ao Breno para ouvir antes de publicar.
- Instalar os programas de voz: `cd ~/meranno-videos/voz && bash inst.sh`. Só depois disso `gera.py`, `refaz.py` e `ouve.py` rodam com `./venv/bin/python`. Cada frase leva de 2 a 5 minutos sem placa de vídeo.
- Se sobrar um barulho solto depois da fala, `voz.py` ignora tudo que vier após 0,8 s de silêncio. Não use frases com pausa maior que essa: divida em duas.
