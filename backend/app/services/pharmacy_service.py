import random

PHARMACY_DATABASE = [
    {
        "id": 1,
        "name": "HealthPlus Pharmacy",
        "address": "402 Medical Center Dr, Suite A",
        "distance": "0.4 mi",
        "rating": 4.8,
        "open": True,
        "phone": "(555) 019-8833",
        "prices": {"Metformin": "$9.00", "Lisinopril": "$12.00", "Atorvastatin": "$15.00", "Amoxicillin": "$8.50", "Aspirin": "$4.00"},
        "stock": {"Metformin": "In Stock", "Lisinopril": "In Stock", "Atorvastatin": "Low Stock", "Amoxicillin": "In Stock", "Aspirin": "In Stock"}
    },
    {
        "id": 2,
        "name": "CityCare Rx",
        "address": "120 Main St, Downtown",
        "distance": "1.2 mi",
        "rating": 4.5,
        "open": True,
        "phone": "(555) 014-9911",
        "prices": {"Metformin": "$11.50", "Lisinopril": "$9.00", "Atorvastatin": "$18.00", "Amoxicillin": "$11.00", "Aspirin": "$3.50"},
        "stock": {"Metformin": "In Stock", "Lisinopril": "In Stock", "Atorvastatin": "In Stock", "Amoxicillin": "Out of Stock", "Aspirin": "In Stock"}
    },
    {
        "id": 3,
        "name": "MediQuick Pharmacy",
        "address": "780 Expressway Blvd",
        "distance": "2.1 mi",
        "rating": 4.2,
        "open": False,
        "phone": "(555) 018-2288",
        "prices": {"Metformin": "$10.00", "Lisinopril": "$14.00", "Atorvastatin": "$13.50", "Amoxicillin": "$9.00", "Aspirin": "$5.00"},
        "stock": {"Metformin": "Low Stock", "Lisinopril": "In Stock", "Atorvastatin": "In Stock", "Amoxicillin": "In Stock", "Aspirin": "In Stock"}
    },
    {
        "id": 4,
        "name": "Walgreens Health",
        "address": "555 Oak Avenue",
        "distance": "3.5 mi",
        "rating": 4.6,
        "open": True,
        "phone": "(555) 011-4477",
        "prices": {"Metformin": "$8.00", "Lisinopril": "$10.00", "Atorvastatin": "$16.00", "Amoxicillin": "$10.00", "Aspirin": "$4.50"},
        "stock": {"Metformin": "In Stock", "Lisinopril": "Low Stock", "Atorvastatin": "In Stock", "Amoxicillin": "In Stock", "Aspirin": "In Stock"}
    }
]

HOSPITALS_DATABASE = [
    {
        "id": 1,
        "name": "City General Hospital & Trauma Center",
        "address": "100 Emergency Way",
        "distance": "1.5 mi",
        "phone": "911",
        "type": "ER / Trauma Level 1",
        "rating": 4.4,
        "open": True
    },
    {
        "id": 2,
        "name": "Valley Urgent Care & Clinic",
        "address": "885 Valley Plaza Dr",
        "distance": "2.8 mi",
        "phone": "(555) 010-2200",
        "type": "Urgent Care",
        "rating": 4.7,
        "open": True
    },
    {
        "id": 3,
        "name": "Pediatric & Family First Clinic",
        "address": "334 Pine St",
        "distance": "4.1 mi",
        "phone": "(555) 016-5500",
        "type": "Clinic",
        "rating": 4.1,
        "open": True
    }
]

def search_pharmacies(medicine_name: str = None) -> list:
    """Returns local pharmacies. If medicine_name is supplied, returns availability and price details."""
    results = []
    med_key = None
    if medicine_name:
        # Match case-insensitive keys
        for key in ["Metformin", "Lisinopril", "Atorvastatin", "Amoxicillin", "Aspirin"]:
            if key.lower() in medicine_name.lower():
                med_key = key
                break
    
    for pharm in PHARMACY_DATABASE:
        item = {
            "id": pharm["id"],
            "name": pharm["name"],
            "address": pharm["address"],
            "distance": pharm["distance"],
            "rating": pharm["rating"],
            "open": pharm["open"],
            "phone": pharm["phone"],
        }
        if med_key:
            item["price"] = pharm["prices"].get(med_key, "$10.00")
            item["availability"] = pharm["stock"].get(med_key, "In Stock")
            item["searchedMedicine"] = med_key
        else:
            item["price"] = None
            item["availability"] = None
            item["searchedMedicine"] = None
            
        results.append(item)
    return results

def get_nearby_medical_facilities() -> list:
    """Returns list of nearby hospitals and clinics."""
    return HOSPITALS_DATABASE
