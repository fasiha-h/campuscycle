"""A small demo of reserving, riding and returning bikes.

The Kaggle data has no stations or bookings, so this fleet is an example and is
never mixed with the analytics. It lives in memory and resets when the server
restarts. A real service would use a database and user accounts.

    reserved -> active -> returned
        |
        +-> cancelled (or expired after 15 minutes)
"""
import time
from threading import Lock
from uuid import uuid4

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter(tags=["Demo rides"])

HOLD_SECONDS = 15 * 60
LONGEST_RIDE_SECONDS = 2 * 60 * 60
# id: (name, docks, bikes at the start)
START = {
    "gate": ("Main Gate", 12, 9),
    "library": ("Library", 14, 6),
    "science": ("Science Block", 10, 2),
    "hostels": ("Hostels", 14, 11),
    "sports": ("Sports Complex", 8, 0),
}

lock = Lock()  # Stops two visitors from taking the last bike at the same moment.
stations: dict[str, dict] = {}
rides: dict[str, dict] = {}


class StationChoice(BaseModel):
    station: str


def reset() -> None:
    """Put every bike back at its starting station."""
    stations.clear()
    rides.clear()
    number = 101
    for key, (name, docks, bikes) in START.items():
        stations[key] = {"name": name, "docks": docks, "bikes": [f"CC-{number + i}" for i in range(bikes)]}
        number += bikes


reset()


def release_old_rides() -> None:
    """End forgotten reservations and rides, so that bikes become free again."""
    now = time.time()
    for ride in rides.values():
        limit = {"reserved": HOLD_SECONDS, "active": LONGEST_RIDE_SECONDS}.get(ride["status"])
        if limit and now - ride["since"] > limit:
            stations[ride["origin"]]["bikes"].append(ride["bike"])
            ride["status"] = "cancelled" if ride["status"] == "reserved" else "returned"
            ride["since"] = now


def find_station(key: str) -> dict:
    if key not in stations:
        raise HTTPException(404, "This station does not exist.")
    return stations[key]


def find_ride(ride_id: str, *allowed: str) -> dict:
    release_old_rides()
    if ride_id not in rides:
        raise HTTPException(404, "This ride has ended or the demo was restarted.")
    if allowed and rides[ride_id]["status"] not in allowed:
        raise HTTPException(409, f"This ride is already {rides[ride_id]['status']}.")
    return rides[ride_id]


def show(ride_id: str) -> dict:
    ride = rides[ride_id]
    return {
        "id": ride_id,
        "bike": ride["bike"],
        "status": ride["status"],
        "origin": stations[ride["origin"]]["name"],
        "destination": ride.get("destination"),
        # Seconds in the current step. The browser continues counting from here.
        "seconds": ride.get("duration", int(time.time() - ride["since"])),
        "hold_seconds": HOLD_SECONDS,
    }


@router.get("/stations")
def list_stations():
    with lock:
        release_old_rides()
        return [
            {"id": key, "name": s["name"], "docks": s["docks"], "bikes": len(s["bikes"])}
            for key, s in stations.items()
        ]


@router.post("/rides")
def reserve(choice: StationChoice):
    with lock:
        release_old_rides()
        station = find_station(choice.station)
        if not station["bikes"]:
            raise HTTPException(409, f"{station['name']} has no bikes left. Choose another station.")
        ride_id = uuid4().hex
        rides[ride_id] = {"bike": station["bikes"].pop(0), "status": "reserved", "origin": choice.station, "since": time.time()}
        return show(ride_id)


@router.get("/rides/{ride_id}")
def get_ride(ride_id: str):
    with lock:
        find_ride(ride_id)
        return show(ride_id)


@router.post("/rides/{ride_id}/start")
def start(ride_id: str):
    with lock:
        find_ride(ride_id, "reserved").update(status="active", since=time.time())
        return show(ride_id)


@router.post("/rides/{ride_id}/cancel")
def cancel(ride_id: str):
    with lock:
        ride = find_ride(ride_id, "reserved")
        stations[ride["origin"]]["bikes"].append(ride["bike"])
        ride.update(status="cancelled")
        return show(ride_id)


@router.post("/rides/{ride_id}/return")
def return_bike(ride_id: str, choice: StationChoice):
    with lock:
        ride = find_ride(ride_id, "active")
        station = find_station(choice.station)
        if len(station["bikes"]) >= station["docks"]:
            raise HTTPException(409, f"{station['name']} is full. Choose another station.")
        station["bikes"].append(ride["bike"])
        ride.update(status="returned", destination=station["name"], duration=int(time.time() - ride["since"]))
        return show(ride_id)
