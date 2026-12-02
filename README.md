# Agenda de Barbearia

Sistema de agendamento para barbearias: o dono controla a agenda, os clientes marcam pelo celular e as mensagens de confirmação, lembrete e cobrança saem prontas para o WhatsApp.

**[Ver o sistema no ar](https://raysousa99.github.io/agenda-barbearia/)**: toque em **"Ver com dados de exemplo"** para abrir a Barbearia Navalha já preenchida.

![Capa do projeto Agenda de Barbearia](img/capa.webp)

## Funcionalidades

**Para o dono**
- Agenda do dia com filtro por profissional, resumo de agendamentos, confirmados, faltas e valor previsto
- Status automáticos: confirma na hora do corte e conclui depois do término
- Fila de **mensagens para enviar agora**: lembrete 1 dia antes, lembrete perto do horário e agradecimento
- Aniversariantes do dia e do mês, com parabéns pronto para enviar
- Folgas semanais por profissional e bloqueios (férias, feriados, consultas)
- **Lista de espera**: quando um horário vaga, o sistema avisa quem estava esperando
- Histórico de clientes e botão "chamar de volta" para quem sumiu há mais de X dias
- **Clube de assinatura**: planos mensais com cortes inclusos, controle de uso, pagamentos e cobranças automáticas
- Ajustes de serviços, preços, horários, pausa de almoço, equipe, endereço por CEP (ViaCEP) e textos das mensagens

**Para o cliente**
- Página de agendamento em 5 passos: dados, serviço, profissional, dia e horário (só mostra horários livres)
- Reconhece o cliente fixo pelo WhatsApp e mostra as opções do clube dele
- "Meus horários" para remarcar ou cancelar dentro do prazo definido pela barbearia

![Agenda do dono](img/agenda.webp)
![Clube de assinatura](img/clube.webp)

## Tecnologias

HTML, CSS e JavaScript puro, sem framework. Os dados ficam salvos no navegador (localStorage). O endereço é buscado pela API pública do ViaCEP, e as mensagens usam links de conversa do WhatsApp (`wa.me`).

## Estrutura

```
index.html        página
css/estilo.css    estilos
js/app.js         regras de agenda, telas, mensagens, clube e armazenamento
img/              favicon, imagem de compartilhamento e capturas
```

## Próximos passos (versão final)

- Servidor e banco de dados para os clientes agendarem do próprio celular em tempo real
- API oficial do WhatsApp para enviar as mensagens sem precisar tocar em "Enviar"
- Login do dono e dos profissionais

---

Projeto de portfólio desenvolvido por [Ray Sousa](https://raysousa99.github.io/portfolio/) · Barbearia fictícia criada para demonstração.
