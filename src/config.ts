// The Sheet's script address. This is not a secret. The passcode protects the Sheet and is typed on each phone.
export const SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbymtX3ko2YtS_bkKAa-lt0VuOP-f18B6sd7X7b8wwn-TCh7yPOuULJS7j7NHC9KfmrKdg/exec';

export const EVENT = 'FTC National';
export const APP_VERSION = '1.0.0';
export const CONFIG_VERSION = 'pit-1';
export const MAX_PHOTOS = 3;

export const DRIVETRAINS = ['Mecanum', 'Tank', 'Swerve', 'Other'] as const;

export interface Values {
  teamNumber: string;
  scouter: string;
  drivetrain: string;
  driveMotors: number;
  driveRatio: string;
  launcher: string;
  shooterMotors: number;
  hooded: boolean;
  adjustableHood: boolean;
  doubleFlywheel: boolean;
  otherLauncher: boolean;
  holds: number;
  shootWhileMoving: boolean;
  intakeLeft: boolean;
  intakeTop: boolean;
  intakeBottom: boolean;
  intakeRight: boolean;
  autoLeave: boolean;
  autoPark: boolean;
  autoLaunches: number;
  teleLaunches: number;
  endPark: boolean;
  playsDefence: boolean;
  overPossess: boolean;
  autoAim: boolean;
  comment: string;
}

export const EMPTY: Values = {
  teamNumber: '',
  scouter: '',
  drivetrain: '',
  driveMotors: 0,
  driveRatio: '',
  launcher: '',
  shooterMotors: 0,
  hooded: false,
  adjustableHood: false,
  doubleFlywheel: false,
  otherLauncher: false,
  holds: 0,
  shootWhileMoving: false,
  intakeLeft: false,
  intakeTop: false,
  intakeBottom: false,
  intakeRight: false,
  autoLeave: false,
  autoPark: false,
  autoLaunches: 0,
  teleLaunches: 0,
  endPark: false,
  playsDefence: false,
  overPossess: false,
  autoAim: false,
  comment: '',
};

export type NumberKey =
  | 'driveMotors'
  | 'shooterMotors'
  | 'holds'
  | 'autoLaunches'
  | 'teleLaunches';
export type TickKey =
  | 'hooded'
  | 'adjustableHood'
  | 'doubleFlywheel'
  | 'otherLauncher'
  | 'shootWhileMoving'
  | 'intakeLeft'
  | 'intakeTop'
  | 'intakeBottom'
  | 'intakeRight'
  | 'autoLeave'
  | 'autoPark'
  | 'endPark'
  | 'playsDefence'
  | 'overPossess'
  | 'autoAim';

export const COUNTER_MAX: Record<NumberKey, number> = {
  driveMotors: 12,
  shooterMotors: 8,
  holds: 50,
  autoLaunches: 200,
  teleLaunches: 500,
};

/** Checks the form. Returns a list of what is missing, empty when it can be saved. */
export function problems(v: Values): string[] {
  const out: string[] = [];
  if (!/^\d{1,5}$/.test(v.teamNumber.trim())) out.push('Choose the team');
  if (v.scouter.trim() === '') out.push('Type your name');
  if (v.drivetrain === '') out.push('Choose the drivetrain');
  return out;
}
