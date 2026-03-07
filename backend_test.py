#!/usr/bin/env python3
"""
Backend API Testing for Roadside Assistance App
Tests all backend APIs including auth, service requests, and driver assignment
"""

import requests
import json
import time
import sys
from datetime import datetime

# Base URL from frontend environment
BASE_URL = "https://roadside-rescue-62.preview.emergentagent.com/api"

class RoadsideAPITester:
    def __init__(self):
        self.base_url = BASE_URL
        self.session = requests.Session()
        self.auth_token = None
        self.user_data = None
        self.test_results = []
        
    def log_test(self, test_name, success, message, response_data=None):
        """Log test results"""
        result = {
            "test": test_name,
            "success": success,
            "message": message,
            "timestamp": datetime.now().isoformat(),
            "response_data": response_data
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status}: {test_name} - {message}")
        if not success and response_data:
            print(f"   Response: {response_data}")
    
    def test_auth_register(self):
        """Test user registration API"""
        test_name = "User Registration API"
        
        # Generate unique email for testing
        timestamp = int(time.time())
        test_user = {
            "email": f"testuser{timestamp}@example.com",
            "password": "SecurePass123!",
            "name": "John Doe",
            "phone": "(555) 123-4567"
        }
        
        try:
            response = self.session.post(f"{self.base_url}/auth/register", json=test_user)
            
            if response.status_code == 200:
                data = response.json()
                if "access_token" in data and "user" in data:
                    self.auth_token = data["access_token"]
                    self.user_data = data["user"]
                    self.session.headers.update({"Authorization": f"Bearer {self.auth_token}"})
                    self.log_test(test_name, True, f"User registered successfully with ID: {data['user']['id']}")
                    return True
                else:
                    self.log_test(test_name, False, "Missing access_token or user in response", data)
            else:
                self.log_test(test_name, False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_test(test_name, False, f"Exception: {str(e)}")
        
        return False
    
    def test_auth_login(self):
        """Test user login API"""
        test_name = "User Login API"
        
        if not self.user_data:
            self.log_test(test_name, False, "No user data available for login test")
            return False
        
        login_data = {
            "email": self.user_data["email"],
            "password": "SecurePass123!"
        }
        
        try:
            # Clear existing token to test fresh login
            old_token = self.auth_token
            self.session.headers.pop("Authorization", None)
            
            response = self.session.post(f"{self.base_url}/auth/login", json=login_data)
            
            if response.status_code == 200:
                data = response.json()
                if "access_token" in data and "user" in data:
                    self.auth_token = data["access_token"]
                    self.session.headers.update({"Authorization": f"Bearer {self.auth_token}"})
                    self.log_test(test_name, True, "Login successful, token received")
                    return True
                else:
                    self.log_test(test_name, False, "Missing access_token or user in response", data)
            else:
                self.log_test(test_name, False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_test(test_name, False, f"Exception: {str(e)}")
        
        return False
    
    def test_auth_me(self):
        """Test get current user API"""
        test_name = "Get Current User API"
        
        if not self.auth_token:
            self.log_test(test_name, False, "No auth token available")
            return False
        
        try:
            response = self.session.get(f"{self.base_url}/auth/me")
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and "email" in data:
                    self.log_test(test_name, True, f"User data retrieved for: {data['email']}")
                    return True
                else:
                    self.log_test(test_name, False, "Missing user fields in response", data)
            else:
                self.log_test(test_name, False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_test(test_name, False, f"Exception: {str(e)}")
        
        return False
    
    def test_create_service_request(self):
        """Test creating a service request"""
        test_name = "Create Service Request API"
        
        if not self.auth_token:
            self.log_test(test_name, False, "No auth token available")
            return False
        
        request_data = {
            "service_type": "flat_tire",
            "address": "123 Main Street",
            "city": "Springfield",
            "state": "IL",
            "zip_code": "62701",
            "vehicle_make": "Toyota",
            "vehicle_model": "Camry",
            "vehicle_year": "2020",
            "vehicle_color": "Blue",
            "additional_notes": "Front left tire is completely flat"
        }
        
        try:
            response = self.session.post(f"{self.base_url}/requests", json=request_data)
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and data["status"] == "pending":
                    self.current_request_id = data["id"]
                    self.log_test(test_name, True, f"Service request created with ID: {data['id']}")
                    return True
                else:
                    self.log_test(test_name, False, "Invalid response structure", data)
            else:
                self.log_test(test_name, False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_test(test_name, False, f"Exception: {str(e)}")
        
        return False
    
    def test_driver_assignment(self):
        """Test automatic driver assignment after 6 seconds"""
        test_name = "Auto Driver Assignment"
        
        if not hasattr(self, 'current_request_id'):
            self.log_test(test_name, False, "No current request ID available")
            return False
        
        print(f"⏳ Waiting 6 seconds for driver assignment...")
        time.sleep(6)
        
        try:
            response = self.session.get(f"{self.base_url}/requests/{self.current_request_id}")
            
            if response.status_code == 200:
                data = response.json()
                if data["status"] == "assigned" and data.get("driver_name") and data.get("eta_minutes"):
                    self.log_test(test_name, True, f"Driver assigned: {data['driver_name']}, ETA: {data['eta_minutes']} minutes")
                    return True
                elif data["status"] == "pending":
                    self.log_test(test_name, False, "Driver not assigned after 6 seconds", data)
                else:
                    self.log_test(test_name, False, f"Unexpected status: {data['status']}", data)
            else:
                self.log_test(test_name, False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_test(test_name, False, f"Exception: {str(e)}")
        
        return False
    
    def test_get_active_request(self):
        """Test getting active request"""
        test_name = "Get Active Request API"
        
        if not self.auth_token:
            self.log_test(test_name, False, "No auth token available")
            return False
        
        try:
            response = self.session.get(f"{self.base_url}/requests/active")
            
            if response.status_code == 200:
                data = response.json()
                if data and "id" in data:
                    self.log_test(test_name, True, f"Active request found: {data['id']}, Status: {data['status']}")
                    return True
                elif data is None:
                    self.log_test(test_name, True, "No active request (valid response)")
                    return True
                else:
                    self.log_test(test_name, False, "Invalid response structure", data)
            else:
                self.log_test(test_name, False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_test(test_name, False, f"Exception: {str(e)}")
        
        return False
    
    def test_cancel_request(self):
        """Test canceling a request"""
        test_name = "Cancel Request API"
        
        if not hasattr(self, 'current_request_id'):
            self.log_test(test_name, False, "No current request ID available")
            return False
        
        try:
            response = self.session.patch(f"{self.base_url}/requests/{self.current_request_id}/cancel")
            
            if response.status_code == 200:
                data = response.json()
                if "message" in data:
                    self.log_test(test_name, True, "Request cancelled successfully")
                    return True
                else:
                    self.log_test(test_name, False, "Invalid response structure", data)
            else:
                self.log_test(test_name, False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_test(test_name, False, f"Exception: {str(e)}")
        
        return False
    
    def test_request_history(self):
        """Test getting request history"""
        test_name = "Request History API"
        
        if not self.auth_token:
            self.log_test(test_name, False, "No auth token available")
            return False
        
        try:
            response = self.session.get(f"{self.base_url}/requests")
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_test(test_name, True, f"Request history retrieved: {len(data)} requests found")
                    return True
                else:
                    self.log_test(test_name, False, "Response is not a list", data)
            else:
                self.log_test(test_name, False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_test(test_name, False, f"Exception: {str(e)}")
        
        return False
    
    def test_create_second_request(self):
        """Test creating a second request for history verification"""
        test_name = "Create Second Service Request"
        
        if not self.auth_token:
            self.log_test(test_name, False, "No auth token available")
            return False
        
        request_data = {
            "service_type": "jump_start",
            "address": "456 Oak Avenue",
            "city": "Springfield",
            "state": "IL",
            "zip_code": "62702",
            "vehicle_make": "Honda",
            "vehicle_model": "Civic",
            "vehicle_year": "2019",
            "vehicle_color": "Red",
            "additional_notes": "Battery completely dead"
        }
        
        try:
            response = self.session.post(f"{self.base_url}/requests", json=request_data)
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and data["status"] == "pending":
                    self.log_test(test_name, True, f"Second service request created with ID: {data['id']}")
                    return True
                else:
                    self.log_test(test_name, False, "Invalid response structure", data)
            else:
                self.log_test(test_name, False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_test(test_name, False, f"Exception: {str(e)}")
        
        return False
    
    def test_auth_logout(self):
        """Test user logout API"""
        test_name = "User Logout API"
        
        if not self.auth_token:
            self.log_test(test_name, False, "No auth token available")
            return False
        
        try:
            response = self.session.post(f"{self.base_url}/auth/logout")
            
            if response.status_code == 200:
                data = response.json()
                if "message" in data:
                    self.log_test(test_name, True, "Logout successful")
                    return True
                else:
                    self.log_test(test_name, False, "Invalid response structure", data)
            else:
                self.log_test(test_name, False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_test(test_name, False, f"Exception: {str(e)}")
        
        return False
    
    def run_all_tests(self):
        """Run all backend API tests"""
        print(f"🚀 Starting Roadside Assistance Backend API Tests")
        print(f"📍 Base URL: {self.base_url}")
        print("=" * 60)
        
        # Test sequence as specified in review request
        tests = [
            self.test_auth_register,
            self.test_auth_login,
            self.test_auth_me,
            self.test_create_service_request,
            self.test_driver_assignment,
            self.test_get_active_request,
            self.test_cancel_request,
            self.test_create_second_request,
            self.test_request_history,
            self.test_auth_logout
        ]
        
        passed = 0
        failed = 0
        
        for test in tests:
            try:
                if test():
                    passed += 1
                else:
                    failed += 1
            except Exception as e:
                print(f"❌ FAIL: {test.__name__} - Unexpected error: {str(e)}")
                failed += 1
            print()  # Add spacing between tests
        
        print("=" * 60)
        print(f"📊 Test Results Summary:")
        print(f"✅ Passed: {passed}")
        print(f"❌ Failed: {failed}")
        print(f"📈 Success Rate: {(passed/(passed+failed)*100):.1f}%")
        
        return passed, failed, self.test_results

def main():
    """Main test execution"""
    tester = RoadsideAPITester()
    passed, failed, results = tester.run_all_tests()
    
    # Return appropriate exit code
    sys.exit(0 if failed == 0 else 1)

if __name__ == "__main__":
    main()