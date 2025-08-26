from starlette.applications import Starlette
from starlette.middleware import Middleware
from starlette.middleware.cors import CORSMiddleware
from starlette.responses import JSONResponse
from starlette.routing import WebSocketRoute, Route, Mount
from starlette.staticfiles import StaticFiles

import json
import uvicorn
import threading
import asyncio
import time
import random

class ErrorHandling():
	async def status404(request, exc):
		return JSONResponse({
			'status': 11,
			'message': 'Router invalid.',
			'data': None
		})

	async def status500(request, exc):
		return JSONResponse({
			'status': 12,
			'message': 'Server error.',
			'data': None
		})

class UDPRead(threading.Thread):
    def __init__(self, host, port, in_count, out_count):
        super().__init__()
        self.host = host
        self.port = port
        self.in_count = in_count
        self.out_count = out_count
    
    def run(self):
        global currentReading
        while True:
            try:
                currentReading[(self.host, self.port)] = {
                    "in": [random.uniform(-60, 0) for i in range(self.in_count)],
                    "out": [random.uniform(-60, 0) for i in range(self.out_count)]
                }
                time.sleep(1 / config['resolution'])
            except Exception as e:
                print(f"Exception occured: {e}")
                pass

def getRoutes(request):
	return JSONResponse({
		'status': 0,
		'message': None,
		'data': config['devices']
	})

async def udpReading(websocket):
    await websocket.accept()
    host = websocket.query_params.get("host")
    port = websocket.query_params.get("port")
    
    while True:
        try:
            await websocket.send_json(currentReading[(host, int(port))])
            await asyncio.sleep(1 / config['resolution'])
        except:
            await websocket.close()
            break

with open('config.json', 'rb') as f:
    config = json.load(f)

currentReading = {}
for route in config['devices']:
    for device in config['devices'][route]:
        if (device['host'], device['port']) in currentReading:
            continue
        # Get in and out counts from device config [in_count, out_count]
        in_count = device['range'][0]
        out_count = device['range'][1]
        
        currentReading[(device['host'], device['port'])] = {"in": [], "out": []}
        UDPRead(device['host'], device['port'], in_count, out_count).start()
        
        print(f"Started UDP reader for {device['name']} ({device['host']}:{device['port']}) with {in_count} in channels and {out_count} out channels")

routes = [
	WebSocketRoute('/udpReading', endpoint=udpReading),
	Route('/getRoutes', endpoint=getRoutes),
	Mount('/static', app=StaticFiles(directory='static', html=True), name="static")
]
middleware = [
    Middleware(CORSMiddleware, allow_origins=['*'], allow_methods=['*'], allow_headers=['*'], allow_credentials=['*'])
]
exception_handlers = {
    404: ErrorHandling.status404,
    500: ErrorHandling.status500
}

app = Starlette(debug=False, routes=routes, middleware=middleware, exception_handlers=exception_handlers)

if __name__ == '__main__':
	uvicorn.run(app, host='0.0.0.0', port=52097, log_level='critical')
