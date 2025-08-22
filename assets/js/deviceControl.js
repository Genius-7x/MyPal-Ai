// js/deviceControl.js

// Import device modules (assuming modular setup)
import * as Alexa from './deviceModules/alexa.js';
import * as GoogleHome from './deviceModules/googleHome.js';
import * as SmartThings from './deviceModules/smartThings.js';
import * as AndroidControl from './deviceModules/androidControl.js';
import * as WindowsControl from './deviceModules/windowsControl.js';
import * as CustomIoT from './deviceModules/customIoT.js';

// Main dispatcher function
export async function handleDeviceCommand(command) {
  /*
  command = {
    intent: 'turnOn' | 'turnOff' | 'setTemperature' | ...,
    deviceType: 'alexa' | 'googleHome' | 'smartThings' | 'android' | 'windows' | 'customIoT',
    deviceId: 'livingRoomLight',  // optional, depends on your device config
    params: { ... }               // extra parameters like brightness, temp, etc.
  }
  */

  try {
    switch(command.deviceType) {
      case 'alexa':
        return await Alexa.control(command);
      case 'googleHome':
        return await GoogleHome.control(command);
      case 'smartThings':
        return await SmartThings.control(command);
      case 'android':
        return await AndroidControl.control(command);
      case 'windows':
        return await WindowsControl.control(command);
      case 'customIoT':
        return await CustomIoT.control(command);
      default:
        throw new Error('Unsupported device type: ' + command.deviceType);
    }
  } catch (err) {
    console.error('Error handling device command:', err);
    return { success: false, error: err.message };
  }
}
