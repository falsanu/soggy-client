# Planty :: The Soggy🌱 - Client

Node.js client that runs on a Raspberry Pi (or any computer) and controls an
Arduino via [Johnny-Five](https://johnny-five.io):

- reads the hygrometer (only powered while measuring, against corrosion)
- measures the water level with an ultrasonic sensor
- starts the water pump when the soil is dry and the tank has water
- sends the data to the Soggy API
- sends a mail when the water tank runs low

## Requirements

- Node.js 22.9 or newer (Node 24 LTS recommended, see `.nvmrc`)
- An Arduino connected via USB, flashed with
  [PingFirmata](https://github.com/rwaldron/johnny-five/wiki/Proximity#pingfirmata)
  (StandardFirmata plus support for the HC-SR04 ultrasonic sensor)

## Getting started

    npm install
    cp .env.example .env   # adjust the values
    npm start

Run in production with pm2: `pm2 start process.yml`.

The serial port of the Arduino is detected automatically. Set `SERIAL_PORT`
(e.g. `/dev/ttyACM0`) if you have more than one serial device connected.

## Configuration

All settings are environment variables, usually kept in `.env`. See
[`.env.example`](.env.example) for every option and its default.

| Variable | Default | Description |
| --- | --- | --- |
| `SERIAL_PORT` | auto | Serial port of the Arduino |
| `DEBUG` | `false` | Dry run: the pump is never switched on, sensors log every reading |
| `API_ENDPOINT` / `API_PATH` | `http://localhost:3000` / `/api/data` | Backend URL |
| `PLANT_ID` | – | Plant id from the API. Without it no data is sent |
| `WATERING_TRIGGER_VALUE` | `800` | 1023 (dry) … 200 (in water). Water when the reading is above |
| `WATERING_TIME` | `5000` | How long the pump runs, in ms |
| `MEASURE_INTERVAL` | `1800000` | How often to measure, in ms. More often means faster corrosion of the hygrometer |
| `MEASURE_SAMPLES` | `10` | Readings averaged per measurement |
| `WATER_TANK_DEPTH` | `150` | Distance sensor to tank bottom, in mm |
| `MIN_WATER_LEVEL` | `30` | Below this water height (mm) the pump stays off and a mail is sent |

Optional low water mail (at most one per `MAIL_INTERVAL`, default 24 h):

| Variable | Description |
| --- | --- |
| `MAIL_USER` / `MAIL_PASS` | SMTP login. For Gmail create an [app password](https://support.google.com/accounts/answer/185833), the normal password no longer works |
| `MAIL_RECEIVER` | Recipient |
| `MAIL_SERVICE` | Well-known service name, default `gmail` |
| `MAIL_HOST` / `MAIL_PORT` | Custom SMTP server instead of `MAIL_SERVICE` |

## Pin Setup

| Part | Pin |
| --- | --- |
| Hygrometer signal | `A0` |
| Hygrometer power | `3` (only powered while measuring, against corrosion) |
| Water pump | `A1` |
| Ultrasonic sensor HC-SR04 | `2` |

## Self test

Check the hardware one part at a time:

    npm run self-test -- hygro   # print soil moisture readings
    npm run self-test -- level   # print water level readings
    npm run self-test -- pump    # run the pump once
    npm run self-test -- mail    # send a test mail

## Development

    npm test       # unit tests (node:test, no hardware needed)
    npm run lint   # ESLint

## Safety

On `SIGINT`/`SIGTERM` and on unexpected errors the client switches the pump and
the hygrometer off before exiting. Without a reading from the water level
sensor the pump is never started, so it cannot run dry.

## Todo
- Create Authentification Stuff
- Create Script to connect Soggy automatically to Web-Server

## Parts

- Arduino [Amazon](https://www.amazon.de/gp/product/B01IHCCKKK/ref=oh_aui_detailpage_o05_s00?ie=UTF8&psc=1) + Raspberry Pi [Amazon](https://www.amazon.de/gp/product/B01DC6MKAQ/ref=oh_aui_detailpage_o03_s01?ie=UTF8&psc=1)
 or Tessel 2 [sparkFun](https://www.amazon.de/gp/product/B01IHCCKKK/ref=oh_aui_detailpage_o05_s00?ie=UTF8&psc=1)
- Hygrometer Pi YL-69 SBT4447 [ebay](http://www.ebay.de/itm/Feuchtigkeitssensor-Blumenerde-Hygrometer-f-Arduino-Raspberry-Pi-YL-69-SBT4447-/171791732904)
- 3-6V Pump [Amazon](https://www.amazon.de/gp/product/B01IA7ILI2/ref=oh_aui_detailpage_o04_s00?ie=UTF8&psc=1)
- Ultra Sonic Sensor HC-SR04 [Amazon](https://www.amazon.de/Keywish-Ultrasonic-Measuring-Transducer-Duemilanove/dp/B072JGNK48/ref=sr_1_1?s=computers&ie=UTF8&qid=1503690225&sr=1-1&keywords=ultrasonic+sensor+hc-sr04)
- BreadBoard [Amazon](https://www.amazon.de/Jumper-Wire-Mit-Breadboard-Female-Female/dp/B073X7GZ1P/ref=sr_1_1?ie=UTF8&qid=1503690205&sr=8-1-spons&keywords=breadboard&psc=1)
- Cable [Amazon](https://www.amazon.de/Aukru-jumper-wire-Steckbrücken-Drahtbrücken/dp/B00MWMEIF2/ref=sr_1_2?s=computers&ie=UTF8&qid=1503690254&sr=1-2&keywords=arduino+kabel) and more Cable [Amazon](https://www.amazon.de/Neuftech-20cm-Steckbrücken-Drahtbrücken-Raspberry/dp/B00NBNIETC/ref=sr_1_3?s=computers&ie=UTF8&qid=1503690254&sr=1-3&keywords=arduino+kabel)
- A beautiful glass of water 🚰
- tape
- a peg

## Tutorials
http://www.instructables.com/id/Automatically-water-your-small-indoor-plant-using-/

https://diyhacking.com/ultrasonic-arduino-water-level-indicator/


## Contribute
If you like please contribute... Any help appreciated :)


![alt text](https://github.com/falsanu/soggy-client/blob/master/doc/soggy-in-action.jpg "Soggy in Action")

---

<div align="center">
  <sub>Created with ❤️ by <a href="https://janfanslau.com">Jan Fanslau</a> </sub>
</div>
