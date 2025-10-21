import requests
import sys
import json
from datetime import datetime

class PlatooNAPITester:
    def __init__(self, base_url="https://adbooster-tr.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.admin_token = None
        self.user_token = None
        self.test_user_id = None
        self.test_account_id = None
        self.test_campaign_id = None
        self.test_payment_id = None
        self.test_ticket_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"   Response: {response.json()}")
                except:
                    print(f"   Response: {response.text}")
                self.failed_tests.append({
                    "test": name,
                    "expected": expected_status,
                    "got": response.status_code,
                    "endpoint": endpoint
                })
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                "test": name,
                "error": str(e),
                "endpoint": endpoint
            })
            return False, {}

    def test_admin_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@admin.com", "password": "admin"}
        )
        if success and 'token' in response:
            self.admin_token = response['token']
            print(f"   Admin token obtained")
            return True
        return False

    def test_user_register(self):
        """Test user registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data={
                "email": f"test_user_{timestamp}@test.com",
                "password": "TestPass123!",
                "full_name": "Test User",
                "telegram_username": "@testuser",
                "whatsapp_number": "+905551234567"
            }
        )
        if success and 'token' in response:
            self.user_token = response['token']
            self.test_user_id = response['user']['id']
            print(f"   User token obtained, ID: {self.test_user_id}")
            return True
        return False

    def test_get_me(self):
        """Test get current user"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200,
            token=self.user_token
        )
        return success

    def test_admin_create_account(self):
        """Test admin creating FB account"""
        success, response = self.run_test(
            "Admin Create FB Account",
            "POST",
            "admin/accounts",
            200,
            data={
                "category_name": "Test Category 50 Dolar",
                "fb_id": "123456789",
                "email": "test@fb.com",
                "password": "fbpass123",
                "cookie": "test_cookie_data",
                "price": 100.0
            },
            token=self.admin_token
        )
        if success and 'id' in response:
            self.test_account_id = response['id']
            print(f"   Account created with ID: {self.test_account_id}")
            return True
        return False

    def test_get_categories(self):
        """Test getting account categories"""
        success, response = self.run_test(
            "Get Account Categories",
            "GET",
            "accounts/categories",
            200,
            token=self.user_token
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} categories")
            return True
        return False

    def test_get_category_accounts(self):
        """Test getting accounts by category"""
        success, response = self.run_test(
            "Get Category Accounts",
            "GET",
            "accounts/category/Test Category 50 Dolar",
            200,
            token=self.user_token
        )
        return success

    def test_payment_settings(self):
        """Test getting payment settings"""
        success, response = self.run_test(
            "Get Payment Settings",
            "GET",
            "payment/settings",
            200
        )
        if success:
            print(f"   USDT/TRY Rate: {response.get('usdt_try_rate', 'N/A')}")
            return True
        return False

    def test_create_payment_request(self):
        """Test creating payment request"""
        success, response = self.run_test(
            "Create Payment Request",
            "POST",
            "payment/request",
            200,
            data={"amount_usdt": 50.0},
            token=self.user_token
        )
        return success

    def test_get_my_payment_requests(self):
        """Test getting user's payment requests"""
        success, response = self.run_test(
            "Get My Payment Requests",
            "GET",
            "payment/my-requests",
            200,
            token=self.user_token
        )
        if success and isinstance(response, list):
            if len(response) > 0:
                self.test_payment_id = response[0]['id']
                print(f"   Found {len(response)} payment requests")
            return True
        return False

    def test_admin_approve_payment(self):
        """Test admin approving payment"""
        if not self.test_payment_id:
            print("   Skipping - No payment request to approve")
            return True
        
        success, response = self.run_test(
            "Admin Approve Payment",
            "POST",
            f"admin/payment-requests/{self.test_payment_id}/approve",
            200,
            token=self.admin_token
        )
        return success

    def test_purchase_account(self):
        """Test purchasing an account"""
        if not self.test_account_id:
            print("   Skipping - No account to purchase")
            return True
            
        success, response = self.run_test(
            "Purchase Account",
            "POST",
            f"accounts/purchase/{self.test_account_id}",
            200,
            token=self.user_token
        )
        return success

    def test_get_purchased_accounts(self):
        """Test getting purchased accounts"""
        success, response = self.run_test(
            "Get Purchased Accounts",
            "GET",
            "accounts/purchased",
            200,
            token=self.user_token
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} purchased accounts")
            return True
        return False

    def test_create_campaign(self):
        """Test creating ad campaign"""
        if not self.test_account_id:
            print("   Skipping - No account to create campaign with")
            return True
            
        success, response = self.run_test(
            "Create Ad Campaign",
            "POST",
            "campaigns/create",
            200,
            data={
                "account_id": self.test_account_id,
                "campaign_type": "website",
                "daily_budget": 50.0,
                "duration_days": 7,
                "target_country": "Turkey",
                "target_url": "https://example.com",
                "ad_title": "Test Campaign",
                "ad_description": "Test campaign description",
                "target_age_group": "18-65",
                "ad_image_url": "https://via.placeholder.com/300"
            },
            token=self.user_token
        )
        if success and 'campaign_id' in response:
            self.test_campaign_id = response['campaign_id']
            print(f"   Campaign created with ID: {self.test_campaign_id}")
            return True
        return False

    def test_get_my_campaigns(self):
        """Test getting user's campaigns"""
        success, response = self.run_test(
            "Get My Campaigns",
            "GET",
            "campaigns/my",
            200,
            token=self.user_token
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} campaigns")
            return True
        return False

    def test_admin_get_campaigns(self):
        """Test admin getting all campaigns"""
        success, response = self.run_test(
            "Admin Get All Campaigns",
            "GET",
            "admin/campaigns",
            200,
            token=self.admin_token
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} campaigns")
            return True
        return False

    def test_admin_approve_campaign(self):
        """Test admin approving campaign"""
        if not self.test_campaign_id:
            print("   Skipping - No campaign to approve")
            return True
            
        success, response = self.run_test(
            "Admin Approve Campaign",
            "POST",
            f"admin/campaigns/{self.test_campaign_id}/approve",
            200,
            token=self.admin_token
        )
        return success

    def test_admin_update_campaign_stats(self):
        """Test admin updating campaign statistics"""
        if not self.test_campaign_id:
            print("   Skipping - No campaign to update")
            return True
            
        success, response = self.run_test(
            "Admin Update Campaign Stats",
            "POST",
            f"admin/campaigns/{self.test_campaign_id}/update-status",
            200,
            data={
                "status": "active",
                "impressions": 1000,
                "clicks": 50,
                "leads": 5,
                "spent": 100.0
            },
            token=self.admin_token
        )
        return success

    def test_admin_add_lead(self):
        """Test admin adding lead data"""
        if not self.test_campaign_id:
            print("   Skipping - No campaign to add lead to")
            return True
            
        success, response = self.run_test(
            "Admin Add Lead Data",
            "POST",
            f"admin/campaigns/{self.test_campaign_id}/add-lead",
            200,
            data={
                "lead_info": json.dumps({
                    "name": "Test Lead",
                    "phone": "+905551234567",
                    "email": "lead@test.com"
                })
            },
            token=self.admin_token
        )
        return success

    def test_create_support_ticket(self):
        """Test creating support ticket"""
        success, response = self.run_test(
            "Create Support Ticket",
            "POST",
            "support/create",
            200,
            data={
                "subject": "Test Support Request",
                "message": "This is a test support message"
            },
            token=self.user_token
        )
        if success and 'ticket_id' in response:
            self.test_ticket_id = response['ticket_id']
            print(f"   Ticket created with ID: {self.test_ticket_id}")
            return True
        return False

    def test_get_my_tickets(self):
        """Test getting user's support tickets"""
        success, response = self.run_test(
            "Get My Support Tickets",
            "GET",
            "support/my-tickets",
            200,
            token=self.user_token
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} tickets")
            return True
        return False

    def test_admin_get_tickets(self):
        """Test admin getting all support tickets"""
        success, response = self.run_test(
            "Admin Get All Support Tickets",
            "GET",
            "admin/support-tickets",
            200,
            token=self.admin_token
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} tickets")
            return True
        return False

    def test_admin_reply_ticket(self):
        """Test admin replying to support ticket"""
        if not self.test_ticket_id:
            print("   Skipping - No ticket to reply to")
            return True
            
        success, response = self.run_test(
            "Admin Reply to Support Ticket",
            "POST",
            f"admin/support-tickets/{self.test_ticket_id}/reply",
            200,
            data={"reply": "This is an admin reply to your support request"},
            token=self.admin_token
        )
        return success

    def test_admin_stats(self):
        """Test admin getting statistics"""
        success, response = self.run_test(
            "Admin Get Stats",
            "GET",
            "admin/stats",
            200,
            token=self.admin_token
        )
        if success:
            print(f"   Stats: Users={response.get('total_users')}, Accounts={response.get('total_accounts')}, Pending Campaigns={response.get('pending_campaigns')}")
            return True
        return False

    def test_delete_campaign(self):
        """Test deleting campaign"""
        if not self.test_campaign_id:
            print("   Skipping - No campaign to delete")
            return True
            
        success, response = self.run_test(
            "Delete Campaign",
            "DELETE",
            f"campaigns/{self.test_campaign_id}",
            200,
            token=self.user_token
        )
        return success

    def test_delete_account(self):
        """Test deleting purchased account"""
        if not self.test_account_id:
            print("   Skipping - No account to delete")
            return True
            
        success, response = self.run_test(
            "Delete Purchased Account",
            "DELETE",
            f"accounts/purchased/{self.test_account_id}",
            200,
            token=self.user_token
        )
        return success

def main():
    print("=" * 60)
    print("PlatooN API Testing Suite")
    print("=" * 60)
    
    tester = PlatooNAPITester()
    
    # Authentication Tests
    print("\n" + "=" * 60)
    print("AUTHENTICATION TESTS")
    print("=" * 60)
    if not tester.test_admin_login():
        print("\n❌ Admin login failed - stopping tests")
        return 1
    
    if not tester.test_user_register():
        print("\n❌ User registration failed - stopping tests")
        return 1
    
    tester.test_get_me()
    
    # Admin Account Management Tests
    print("\n" + "=" * 60)
    print("ADMIN ACCOUNT MANAGEMENT TESTS")
    print("=" * 60)
    tester.test_admin_create_account()
    tester.test_get_categories()
    tester.test_get_category_accounts()
    
    # Payment Tests
    print("\n" + "=" * 60)
    print("PAYMENT TESTS")
    print("=" * 60)
    tester.test_payment_settings()
    tester.test_create_payment_request()
    tester.test_get_my_payment_requests()
    tester.test_admin_approve_payment()
    
    # Account Purchase Tests
    print("\n" + "=" * 60)
    print("ACCOUNT PURCHASE TESTS")
    print("=" * 60)
    tester.test_purchase_account()
    tester.test_get_purchased_accounts()
    
    # Campaign Tests
    print("\n" + "=" * 60)
    print("CAMPAIGN TESTS")
    print("=" * 60)
    tester.test_create_campaign()
    tester.test_get_my_campaigns()
    tester.test_admin_get_campaigns()
    tester.test_admin_approve_campaign()
    tester.test_admin_update_campaign_stats()
    tester.test_admin_add_lead()
    
    # Support Tests
    print("\n" + "=" * 60)
    print("SUPPORT TESTS")
    print("=" * 60)
    tester.test_create_support_ticket()
    tester.test_get_my_tickets()
    tester.test_admin_get_tickets()
    tester.test_admin_reply_ticket()
    
    # Admin Stats
    print("\n" + "=" * 60)
    print("ADMIN STATISTICS TESTS")
    print("=" * 60)
    tester.test_admin_stats()
    
    # Cleanup Tests
    print("\n" + "=" * 60)
    print("CLEANUP TESTS")
    print("=" * 60)
    tester.test_delete_campaign()
    tester.test_delete_account()
    
    # Print results
    print("\n" + "=" * 60)
    print("TEST RESULTS")
    print("=" * 60)
    print(f"📊 Tests passed: {tester.tests_passed}/{tester.tests_run}")
    print(f"✅ Success rate: {(tester.tests_passed/tester.tests_run*100):.1f}%")
    
    if tester.failed_tests:
        print(f"\n❌ Failed tests ({len(tester.failed_tests)}):")
        for failed in tester.failed_tests:
            error_msg = failed.get('error', f"Expected {failed.get('expected')}, got {failed.get('got')}")
            print(f"   - {failed.get('test', 'Unknown')}: {error_msg} ({failed.get('endpoint', 'N/A')})")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())
