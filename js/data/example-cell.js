/* Wharton Creative · example-cell.js
   The parts and wires of a made-up dispensing cell. Everything here is invented for this site:
   the machine, its parts, the tags and every wire. schematic.js turns this list into drawing sheets.

   A part:  TAG: [kind, description, rating, pin rows, 'F' if it sits out on the machine]
            pin rows are "left/right" pairs, one row each: "A1/A2" has both, "L/" left only, "/14" right only
   A wire:  "CLASS TAG:PIN TAG:PIN ..." in the order the wire visits the pins.
            Wires are numbered by the sheet they are listed on: sheet 3, wire 14 is 3014. */
window.WC_EXAMPLE_CELL = {
  id: 'EX',
  name: 'Example dispensing cell',
  rev: 'A',
  date: '2026-12-20',
  classes: {
    L: 'line, 230 VAC', N: 'neutral', PE: 'protective earth',
    P24: '+24 VDC', M24: '0 V', P48: '+48 VDC motion bus', M48: '0 V motion bus',
    SIG: '24 VDC signal', MOT: 'motor phase', AN: 'analog signal', TC: 'thermocouple', CBL: 'data cable'
  },
  sheets: [
    {
      n: 1, title: 'Mains entry and AC distribution',
      note: 'Where mains power comes in, how it is protected and how it is shared out to the supplies, the service outlet and the heater.',
      cols: 'J1 DS1 CB1 FL1 SPD1 | TB1 TB2 TB3 | CB2 CB3 CB4 CB5 XS1 FAN1 GND1',
      dev: {
        J1: ['connector', 'POWER INLET', '200-240 VAC 1PH 16 A', '/L /N /PE', 'F'],
        DS1: ['switch', 'MAIN DISCONNECT 2-POLE', '25 A LOCKABLE', '1/2 3/4'],
        CB1: ['breaker', 'MAIN BREAKER 2-POLE', 'C16', '1/2 3/4'],
        FL1: ['filter', 'LINE FILTER 1-PHASE', '16 A', "L/L' N/N' PE/"],
        SPD1: ['protect', 'SURGE PROTECTOR', 'TYPE 2', '/L /N /PE'],
        TB1: ['terminal', 'AC LINE TERMINALS', 'L', 'IN/1 /2 /3 /4 /5'],
        TB2: ['terminal', 'AC NEUTRAL TERMINALS', 'N', 'IN/1 /2 /3 /4 /5'],
        TB3: ['terminal', 'PROTECTIVE EARTH BAR', 'PE', 'IN/1 /2 /3 /4 /5 /6 /7 /8 /9 /10'],
        CB2: ['breaker', 'BRANCH BREAKER', 'C6 · 24 V SUPPLY', '1/2'],
        CB3: ['breaker', 'BRANCH BREAKER', 'C10 · MOTION SUPPLY', '1/2'],
        CB4: ['breaker', 'BRANCH BREAKER', 'C6 · SERVICE', '1/2'],
        CB5: ['breaker', 'BRANCH BREAKER', 'C4 · HEATER', '1/2'],
        XS1: ['connector', 'SERVICE OUTLET', '230 VAC', 'L/ N/ PE/'],
        FAN1: ['motor', 'CABINET FAN', '230 VAC 18 W', 'L/ N/ PE/'],
        GND1: ['terminal', 'FRAME EARTH STUD', 'M6', 'PE/', 'F']
      },
      nets: [
        'L J1:L DS1:1', 'N J1:N DS1:3', 'PE J1:PE TB3:IN',
        'L DS1:2 CB1:1', 'N DS1:4 CB1:3',
        'L CB1:2 FL1:L', 'N CB1:4 FL1:N', 'PE FL1:PE TB3:1',
        "L FL1:L' TB1:IN", "N FL1:N' TB2:IN",
        'L TB1:5 SPD1:L', 'N TB2:5 SPD1:N', 'PE TB3:2 SPD1:PE',
        'L TB1:1 CB2:1', 'L TB1:2 CB3:1', 'L TB1:3 CB4:1', 'L TB1:4 CB5:1',
        'L CB2:2 PS1:L', 'N TB2:1 PS1:N', 'PE TB3:3 PS1:PE',
        'L CB3:2 PS2:L', 'N TB2:2 PS2:N', 'PE TB3:4 PS2:PE',
        'L CB4:2 XS1:L FAN1:L', 'N TB2:3 XS1:N FAN1:N', 'PE TB3:5 XS1:PE FAN1:PE',
        'L CB5:2 SSR1:1', 'N TB2:4 HTR1:2',
        'PE TB3:6 GND1:PE', 'PE TB3:7 HTR1:PE', 'PE TB3:8 DRV1:PE DRV2:PE DRV3:PE'
      ]
    },
    {
      n: 2, title: 'DC supplies and distribution',
      note: 'The 24 V control supply with its four fused channels, the 48 V motion supply, and the terminals that share them out.',
      cols: 'PS1 PS2 FU1 | EF1 TB21 TB22 | TB20',
      dev: {
        PS1: ['supply', 'POWER SUPPLY 24 VDC', '240 W · 10 A', 'L/+V N/-V PE/13 /14'],
        PS2: ['supply', 'POWER SUPPLY 48 VDC', '480 W · 10 A', 'L/+V N/-V PE/'],
        FU1: ['protect', 'BUS FUSE', '15 A FAST', '1/2'],
        EF1: ['protect', 'ELECTRONIC FUSE 4-CH', '24 VDC · 4 x 4 A', 'IN+/1 0V/2 /3 /4'],
        TB21: ['terminal', '+24 V FIELD TERMINALS', 'FUSED CH 2', 'IN/1 /2 /3 /4 /5 /6'],
        TB22: ['terminal', '48 V MOTION BUS', 'AFTER THE CONTACTORS', '+IN/+1 /+2 /+3 /+4 -IN/-1 /-2 /-3 /-4'],
        TB20: ['terminal', '0 V COMMON TERMINALS', 'CONTROL', 'IN/1 /2 /3 /4 /5 /6 /7 /8 /9 /10']
      },
      nets: [
        'P24 PS1:+V EF1:IN+', 'M24 PS1:-V EF1:0V TB20:IN',
        'P24 EF1:1 PLC1:L+ AX1:L+', 'P24 EF1:2 TB21:IN', 'P24 EF1:3 TB90:+IN', 'P24 EF1:4 TB30:+IN',
        'M24 TB20:1 PLC1:M', 'M24 TB20:2 DI1:M', 'M24 TB20:3 DO1:M', 'M24 TB20:4 AX1:M',
        'M24 TB20:5 TB50:-IN', 'M24 TB20:6 TB60:-IN', 'M24 TB20:7 TB70:-IN', 'M24 TB20:8 TB80:-IN', 'M24 TB20:9 TB90:-IN', 'M24 TB20:10 TB30:-IN',
        'P24 TB21:1 TB50:+IN', 'P24 TB21:2 TB60:+IN', 'P24 TB21:3 TB70:+IN', 'P24 TB21:4 TB80:+IN',
        'P24 TB21:6 PS1:13', 'SIG PS1:14 DI1:I0',
        'P48 PS2:+V FU1:1', 'P48 FU1:2 K1:1', 'M48 PS2:-V TB22:-IN',
        'P48 TB22:+1 DRV1:DC+', 'M48 TB22:-1 DRV1:DC-',
        'P48 TB22:+2 DRV2:DC+', 'M48 TB22:-2 DRV2:DC-',
        'P48 TB22:+3 DRV3:DC+', 'M48 TB22:-3 DRV3:DC-'
      ]
    },
    {
      n: 3, title: 'Safety circuit',
      note: 'Two E-stops and the hood interlock, the two safety relays that watch them, and the pair of contactors that drop the motion bus.',
      cols: 'TB30 ES1 ES2 GS1 | SR1 SR2 | K1 K2 PB1',
      dev: {
        TB30: ['terminal', 'SAFETY SUPPLY TERMINALS', '24 V FUSED CH 4', '+IN/+1 /+2 /+3 /+4 /+5 -IN/-1 /-2 /-3 /-4 /-5'],
        ES1: ['switch', 'E-STOP FRONT', '2 NC · TWIST RELEASE', '12/11 22/21', 'F'],
        ES2: ['switch', 'E-STOP REAR', '2 NC · TWIST RELEASE', '11/12 21/22', 'F'],
        GS1: ['switch', 'HOOD INTERLOCK', '2 NC · CODED', '11/12 21/22', 'F'],
        SR1: ['relay', 'SAFETY RELAY E-STOP', '2-CH · 3 NO 1 NC', 'A1/13 A2/14 S11/23 S12/24 S21/33 S22/34 S33/41 S34/42'],
        SR2: ['relay', 'SAFETY RELAY GUARD', '2-CH · 2 NO 1 NC', 'A1/13 A2/14 S11/23 S12/24 S21/41 S22/42 /S33 /S34'],
        K1: ['relay', 'MOTION BUS CONTACTOR 1', '24 VDC COIL · 20 A', 'A1/A2 1/2 21/22'],
        K2: ['relay', 'MOTION BUS CONTACTOR 2', '24 VDC COIL · 20 A', 'A1/A2 1/2 21/22'],
        PB1: ['switch', 'RESET PUSHBUTTON', 'BLUE · LIT', '13/14 X1/X2', 'F']
      },
      nets: [
        'P24 TB30:+1 SR1:A1', 'M24 TB30:-1 SR1:A2',
        'SIG SR1:S11 ES1:11', 'SIG ES1:12 ES2:11', 'SIG ES2:12 SR1:S12',
        'SIG SR1:S21 ES1:21', 'SIG ES1:22 ES2:21', 'SIG ES2:22 SR1:S22',
        'SIG SR1:S33 PB1:13', 'SIG PB1:14 K1:21', 'SIG K1:22 K2:21', 'SIG K2:22 SR1:S34',
        'P24 TB30:+2 SR1:13 SR1:23', 'SIG SR1:14 SR2:13', 'SIG SR1:24 SR2:23',
        'SIG SR2:14 K1:A1', 'SIG SR2:24 K2:A1', 'M24 TB30:-2 K1:A2 K2:A2',
        'P24 TB30:+3 SR1:33 SR1:41', 'P24 SR1:34 DO1:L+ SV5:1', 'SIG SR1:42 DI1:I1',
        'P24 TB30:+4 SR2:A1 SR2:41', 'M24 TB30:-3 SR2:A2',
        'SIG SR2:S11 GS1:11', 'SIG GS1:12 SR2:S12', 'SIG SR2:S21 GS1:21', 'SIG GS1:22 SR2:S22',
        'SIG SR2:S33 SR2:S34', 'SIG SR2:42 DI1:I2',
        'P48 K1:2 K2:1', 'P48 K2:2 TB22:+IN',
        'M24 TB30:-4 PB1:X2'
      ]
    },
    {
      n: 4, title: 'Controller and I/O',
      note: 'The controller and its input, output and analog modules. Most wires here arrive from other sheets, so nearly every pin carries a destination.',
      cols: 'PLC1 AX1 | DI1 | DO1',
      dev: {
        PLC1: ['plc', 'CONTROLLER CPU', 'ETHERNET · ETHERCAT', 'L+/X1 M/X2 PE/'],
        AX1: ['plc', 'ANALOG MODULE', '4 IN · 2 OUT', 'L+/AI0+ M/AI0- /AI1+ /AI1- /AI2+ /AI2- /AO0 /AO1 /AGND'],
        DI1: ['plc', 'DIGITAL INPUT MODULE', '16 x 24 VDC', 'M/I0 /I1 /I2 /I3 /I4 /I5 /I6 /I7 /I8 /I9 /I10 /I11 /I12 /I13 /I14 /I15'],
        DO1: ['plc', 'DIGITAL OUTPUT MODULE', '16 x 24 VDC 0.5 A', 'L+/Q0 M/Q1 /Q2 /Q3 /Q4 /Q5 /Q6 /Q7 /Q8 /Q9 /Q10 /Q11 /Q12 /Q13 /Q14 /Q15']
      },
      nets: [
        'PE TB3:9 PLC1:PE',
        'SIG DO1:Q0 LT1:R', 'SIG DO1:Q1 LT1:A', 'SIG DO1:Q2 LT1:G', 'SIG DO1:Q3 LT1:BZ',
        'SIG DO1:Q4 PB1:X1', 'SIG DO1:Q5 VC1:TRIG',
        'SIG DO1:Q6 SV2:1', 'SIG DO1:Q7 SV3:1', 'SIG DO1:Q8 SV4:1',
        'SIG DO1:Q9 MC1:RUN', 'SIG DO1:Q10 MC1:DIR',
        'SIG DO1:Q11 K4:A1', 'SIG DO1:Q12 K5:A1',
        'SIG DO1:Q13 TCR1:RUN', 'SIG DO1:Q14 LT2:+',
        'AN AX1:AO0 EPR1:SET'
      ]
    },
    {
      n: 5, title: 'Gantry axes X and Y',
      note: 'The X and Y servo drives with their motors, encoder cables and home sensors, the drive network that starts at the controller, and the clamp that keeps the 48 V bus from rising when an axis brakes.',
      cols: 'TB50 SH1 R1 | DRV1 DRV2 | M1 PX5 M2 PX6',
      dev: {
        TB50: ['terminal', 'AXIS LOGIC TERMINALS', '24 VDC', '+IN/+1 /+2 /+3 /+4 -IN/-1 /-2 /-3 /-4'],
        SH1: ['module', 'SHUNT REGULATOR', '48 V BUS CLAMP', 'DC+/R1 DC-/R2'],
        R1: ['resistor', 'SHUNT RESISTOR', '50 W', '1/ 2/'],
        DRV1: ['drive', 'SERVO DRIVE X', '48 VDC · 10 A', 'DC+/U DC-/V PE/W 24V/PEM 0V/ENC IN/DI1 OUT/'],
        DRV2: ['drive', 'SERVO DRIVE Y', '48 VDC · 10 A', 'DC+/U DC-/V PE/W 24V/PEM 0V/ENC IN/DI1 OUT/'],
        M1: ['motor', 'SERVO MOTOR X', '200 W · ENCODER', 'U/ V/ W/ PE/ ENC/', 'F'],
        PX5: ['sensor', 'HOME SENSOR X', 'PNP NO · 3-WIRE', 'BN/ BK/ BU/', 'F'],
        M2: ['motor', 'SERVO MOTOR Y', '200 W · ENCODER', 'U/ V/ W/ PE/ ENC/', 'F'],
        PX6: ['sensor', 'HOME SENSOR Y', 'PNP NO · 3-WIRE', 'BN/ BK/ BU/', 'F']
      },
      nets: [
        'P24 TB50:+1 DRV1:24V', 'M24 TB50:-1 DRV1:0V',
        'MOT DRV1:U M1:U', 'MOT DRV1:V M1:V', 'MOT DRV1:W M1:W', 'PE DRV1:PEM M1:PE', 'CBL DRV1:ENC M1:ENC',
        'P24 TB50:+2 PX5:BN', 'SIG PX5:BK DRV1:DI1', 'M24 TB50:-2 PX5:BU',
        'P24 TB50:+3 DRV2:24V', 'M24 TB50:-3 DRV2:0V',
        'MOT DRV2:U M2:U', 'MOT DRV2:V M2:V', 'MOT DRV2:W M2:W', 'PE DRV2:PEM M2:PE', 'CBL DRV2:ENC M2:ENC',
        'P24 TB50:+4 PX6:BN', 'SIG PX6:BK DRV2:DI1', 'M24 TB50:-4 PX6:BU',
        'P48 TB22:+4 SH1:DC+', 'M48 TB22:-4 SH1:DC-', 'P48 SH1:R1 R1:1', 'M48 SH1:R2 R1:2',
        'CBL PLC1:X2 DRV1:IN', 'CBL DRV1:OUT DRV2:IN'
      ]
    },
    {
      n: 6, title: 'Z axis and dispense head',
      note: 'The Z drive with its holding brake, the valve driver that fires the dispense valve, the level and needle sensors, and the nozzle heater loop.',
      cols: 'TB60 VC1 TCR1 | DRV3 SSR1 LS1 PX4 | M3 BR1 PX7 SV1 TC1 HTR1',
      dev: {
        TB60: ['terminal', 'HEAD SUPPLY TERMINALS', '24 VDC', '+IN/+1 /+2 /+3 /+4 /+5 /+6 -IN/-1 /-2 /-3 /-4 /-5 /-6'],
        VC1: ['module', 'VALVE DRIVER', 'PULSE · 0.1 ms STEPS', '24V/OUT+ 0V/OUT- TRIG/'],
        TCR1: ['module', 'TEMPERATURE CONTROLLER', 'PID · TYPE K', '24V/OUT+ 0V/OUT- TC+/AL TC-/RUN'],
        DRV3: ['drive', 'SERVO DRIVE Z', '48 VDC · 6 A', 'DC+/U DC-/V PE/W 24V/PEM 0V/ENC IN/DI1 OUT/BR+ /BR-'],
        SSR1: ['relay', 'SOLID STATE RELAY', '230 VAC 10 A', '3+/1 4-/2'],
        LS1: ['sensor', 'SYRINGE LEVEL SENSOR', 'CAPACITIVE PNP', 'BN/ BK/ BU/', 'F'],
        PX4: ['sensor', 'NEEDLE FIND SENSOR', 'FORK PNP', 'BN/ BK/ BU/', 'F'],
        M3: ['motor', 'SERVO MOTOR Z', '100 W · ENCODER', 'U/ V/ W/ PE/ ENC/', 'F'],
        BR1: ['brake', 'HOLDING BRAKE Z', '24 VDC · FAIL-SAFE', '+/ -/', 'F'],
        PX7: ['sensor', 'HOME SENSOR Z', 'PNP NO · 3-WIRE', 'BN/ BK/ BU/', 'F'],
        SV1: ['valve', 'DISPENSE VALVE', '24 VDC FAST COIL', '1/ 2/', 'F'],
        TC1: ['sensor', 'THERMOCOUPLE', 'TYPE K', '+/ -/', 'F'],
        HTR1: ['heater', 'NOZZLE HEATER', '230 VAC 60 W', '1/ 2/ PE/', 'F']
      },
      nets: [
        'P24 TB60:+1 DRV3:24V', 'M24 TB60:-1 DRV3:0V',
        'MOT DRV3:U M3:U', 'MOT DRV3:V M3:V', 'MOT DRV3:W M3:W', 'PE DRV3:PEM M3:PE', 'CBL DRV3:ENC M3:ENC',
        'SIG DRV3:BR+ BR1:+', 'SIG DRV3:BR- BR1:-',
        'P24 TB60:+2 PX7:BN', 'SIG PX7:BK DRV3:DI1', 'M24 TB60:-2 PX7:BU',
        'P24 TB60:+3 VC1:24V', 'M24 TB60:-3 VC1:0V', 'SIG VC1:OUT+ SV1:1', 'SIG VC1:OUT- SV1:2',
        'P24 TB60:+4 LS1:BN', 'SIG LS1:BK DI1:I11', 'M24 TB60:-4 LS1:BU',
        'P24 TB60:+5 PX4:BN', 'SIG PX4:BK DI1:I13', 'M24 TB60:-5 PX4:BU',
        'P24 TB60:+6 TCR1:24V', 'M24 TB60:-6 TCR1:0V',
        'TC TC1:+ TCR1:TC+', 'TC TC1:- TCR1:TC-',
        'SIG TCR1:OUT+ SSR1:3+', 'SIG TCR1:OUT- SSR1:4-', 'SIG TCR1:AL DI1:I12',
        'L SSR1:2 HTR1:1',
        'CBL DRV2:OUT DRV3:IN'
      ]
    },
    {
      n: 7, title: 'Board transport',
      note: 'The conveyor motor and its controller, the three board sensors, and the hand-off signals to the machines before and after this one.',
      cols: 'TB70 K4 K5 | MC1 PX1 PX2 PX3 | M4 J8 J9',
      dev: {
        TB70: ['terminal', 'TRANSPORT SUPPLY TERMINALS', '24 VDC', '+IN/+1 /+2 /+3 /+4 /+5 /+6 -IN/-1 /-2 /-3 /-4 /-5 /-6'],
        K4: ['relay', 'RELAY MACHINE READY', '24 VDC · 1 CO', 'A1/A2 11/14 /12'],
        K5: ['relay', 'RELAY BOARD AVAILABLE', '24 VDC · 1 CO', 'A1/A2 11/14 /12'],
        MC1: ['drive', 'CONVEYOR MOTOR CONTROLLER', 'STEPPER · 3 A', '24V/A+ 0V/A- RUN/B+ DIR/B-'],
        PX1: ['sensor', 'BOARD AT ENTRY', 'PHOTO PNP', 'BN/ BK/ BU/', 'F'],
        PX2: ['sensor', 'BOARD AT STOP', 'PHOTO PNP', 'BN/ BK/ BU/', 'F'],
        PX3: ['sensor', 'BOARD AT EXIT', 'PHOTO PNP', 'BN/ BK/ BU/', 'F'],
        M4: ['motor', 'CONVEYOR MOTOR', 'STEPPER 2-PHASE', 'A+/ A-/ B+/ B-/', 'F'],
        J8: ['connector', 'UPSTREAM INTERFACE', 'SMEMA', '1/ 2/ 3/ 4/', 'F'],
        J9: ['connector', 'DOWNSTREAM INTERFACE', 'SMEMA', '1/ 2/ 3/ 4/', 'F']
      },
      nets: [
        'P24 TB70:+1 MC1:24V', 'M24 TB70:-1 MC1:0V',
        'MOT MC1:A+ M4:A+', 'MOT MC1:A- M4:A-', 'MOT MC1:B+ M4:B+', 'MOT MC1:B- M4:B-',
        'P24 TB70:+2 PX1:BN', 'SIG PX1:BK DI1:I4', 'M24 TB70:-2 PX1:BU',
        'P24 TB70:+3 PX2:BN', 'SIG PX2:BK DI1:I5', 'M24 TB70:-3 PX2:BU',
        'P24 TB70:+4 PX3:BN', 'SIG PX3:BK DI1:I6', 'M24 TB70:-4 PX3:BU',
        'M24 TB70:-5 K4:A2 K5:A2',
        'SIG K4:11 J8:1', 'SIG K4:14 J8:2', 'P24 TB70:+5 J8:3', 'SIG J8:4 DI1:I9',
        'SIG K5:11 J9:3', 'SIG K5:14 J9:4', 'P24 TB70:+6 J9:1', 'SIG J9:2 DI1:I10'
      ]
    },
    {
      n: 8, title: 'Air supply and valves',
      note: 'The electrical side of the pneumatics: the pressure switch and transmitter, the regulator that sets syringe pressure, and the valve coils.',
      cols: 'TB80 | PSW1 PT1 EPR1 RS1 RS2 | SV2 SV3 SV4 SV5',
      dev: {
        TB80: ['terminal', 'VALVE AND SENSOR TERMINALS', '24 VDC', '+IN/+1 /+2 /+3 /+4 /+5 -IN/-1 /-2 /-3 /-4 /-5 /-6'],
        PSW1: ['sensor', 'AIR PRESSURE SWITCH', 'SET 5 BAR · NO', '1/2', 'F'],
        PT1: ['sensor', 'PRESSURE TRANSMITTER', '0-10 BAR · 4-20 mA', '+/-', 'F'],
        EPR1: ['valve', 'ELECTRONIC REGULATOR', 'SYRINGE AIR · 0-10 V', '24V/MON 0V/GND SET/', 'F'],
        RS1: ['sensor', 'LIFT UP SWITCH', 'REED · 2-WIRE', 'BN/BU', 'F'],
        RS2: ['sensor', 'LIFT DOWN SWITCH', 'REED · 2-WIRE', 'BN/BU', 'F'],
        SV2: ['valve', 'VALVE BOARD STOP', '24 VDC · 5/2', '1/2', 'F'],
        SV3: ['valve', 'VALVE BOARD LIFT', '24 VDC · 5/2', '1/2', 'F'],
        SV4: ['valve', 'VALVE SYRINGE AIR', '24 VDC · 3/2', '1/2', 'F'],
        SV5: ['valve', 'VALVE SOFT START AND DUMP', '24 VDC · 3/2', '1/2', 'F']
      },
      nets: [
        'P24 TB80:+1 PSW1:1', 'SIG PSW1:2 DI1:I3',
        'P24 TB80:+2 PT1:+', 'AN PT1:- AX1:AI0+', 'M24 TB80:-1 AX1:AI0-',
        'P24 TB80:+3 EPR1:24V', 'M24 TB80:-2 EPR1:0V', 'AN EPR1:MON AX1:AI1+', 'AN EPR1:GND AX1:AGND AX1:AI1-',
        'M24 TB80:-3 SV2:2', 'M24 TB80:-4 SV3:2', 'M24 TB80:-5 SV4:2', 'M24 TB80:-6 SV5:2',
        'P24 TB80:+4 RS1:BN', 'SIG RS1:BU DI1:I7',
        'P24 TB80:+5 RS2:BN', 'SIG RS2:BU DI1:I8'
      ]
    },
    {
      n: 9, title: 'Operator station and network',
      note: 'The panel PC, the Ethernet switch, the alignment camera with its ring light, and the lights and buttons the operator uses.',
      cols: 'TB90 PB2 PB3 | ESW1 HMI1 CAM1 | J10 LT3 LT1 LT2',
      dev: {
        TB90: ['terminal', 'OPERATOR SUPPLY TERMINALS', '24 V FUSED CH 3', '+IN/+1 /+2 /+3 /+4 /+5 /+6 -IN/-1 /-2 /-3 /-4 /-5 /-6'],
        PB2: ['switch', 'CYCLE START', 'GREEN · NO', '13/14', 'F'],
        PB3: ['switch', 'CYCLE STOP', 'RED · NC', '11/12', 'F'],
        ESW1: ['module', 'ETHERNET SWITCH', '5-PORT UNMANAGED', '24V/P1 0V/P2 /P3 /P4 /P5'],
        HMI1: ['module', 'OPERATOR PANEL PC', '15 IN TOUCH', '24V/ETH 0V/ PE/', 'F'],
        CAM1: ['module', 'ALIGNMENT CAMERA', 'GIGE · 5 MP', '24V/ETH 0V/STR+ /STR-', 'F'],
        J10: ['connector', 'FACTORY NETWORK PORT', 'RJ45 BULKHEAD', 'ETH/', 'F'],
        LT3: ['light', 'RING LIGHT', '24 VDC STROBE', '+/ -/', 'F'],
        LT1: ['light', 'STACK LIGHT', '3-COLOUR + BUZZER', 'R/ A/ G/ BZ/ COM/', 'F'],
        LT2: ['light', 'WORK LIGHT', 'LED 24 VDC', '+/ -/', 'F']
      },
      nets: [
        'P24 TB90:+1 HMI1:24V', 'M24 TB90:-1 HMI1:0V', 'PE TB3:10 HMI1:PE',
        'P24 TB90:+2 ESW1:24V', 'M24 TB90:-2 ESW1:0V',
        'CBL ESW1:P1 PLC1:X1', 'CBL ESW1:P2 HMI1:ETH', 'CBL ESW1:P3 CAM1:ETH', 'CBL ESW1:P4 J10:ETH',
        'P24 TB90:+3 CAM1:24V', 'M24 TB90:-3 CAM1:0V', 'SIG CAM1:STR+ LT3:+', 'SIG CAM1:STR- LT3:-',
        'M24 TB90:-4 LT1:COM', 'M24 TB90:-5 LT2:-',
        'P24 TB90:+4 PB2:13', 'SIG PB2:14 DI1:I14',
        'P24 TB90:+5 PB3:11', 'SIG PB3:12 DI1:I15'
      ]
    }
  ]
};
