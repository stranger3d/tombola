# Tomboloni

La tombola di famiglia da giocare insieme dal telefono, senza account.

1. Chi organizza apre il sito, tocca **Crea una partita da condividere** e poi **Invita**.
2. Gli altri aprono il link e scrivono il proprio nome.
3. Si estrae a turno; numeri e vincite appaiono a tutti.

È una pagina sola (`index.html`). I telefoni si parlano tramite server MQTT pubblici e gratuiti;
i messaggi sono cifrati con una chiave ricavata dal codice della partita, quindi chi ha il link può giocare.

`mqtt.min.js` è [MQTT.js](https://github.com/mqttjs/MQTT.js) 5.18.1, licenza MIT (`mqtt.LICENSE.md`).
