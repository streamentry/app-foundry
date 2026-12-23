import {Stack} from 'expo-router';
import {TelemetryProvider} from '@foundry/telemetry';
export default function Layout(){return <TelemetryProvider><Stack screenOptions={{headerShown:false}}/></TelemetryProvider>;}
