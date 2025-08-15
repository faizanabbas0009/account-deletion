import { Component, OnInit } from '@angular/core';
import { FormGroup, FormBuilder, Validators } from "@angular/forms";
import { ToastrService } from "ngx-toastr";
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  title = 'account-deletion';
  deletionForm: FormGroup;
  appName: string = "";
  isSpinner = true;
  loggedInUser = "";
  loggedInUserId = null;
  dissabledBtn = false;
  submitted = false;
  credentialsVerified = false;
  showCredentialError = false;


constructor(
  private toastr: ToastrService,
    private fb: FormBuilder,
    private http: HttpClient
){}
  ngOnInit(): void {
    this.deletionForm = this.fb.group({
      username: ["", [Validators.required]],
      password: ["", [Validators.required]],
    });
  }


  deleteAccount() {
    this.submitted = true;
    this.showCredentialError = false;

    if (this.deletionForm.invalid) {
      this.toastr.error("Please provide Username OR Password!");
      console.log("Form is invalid");
      return;
    }

    this.dissabledBtn = true;
    this.isSpinner = true;

    const formValues = this.deletionForm.getRawValue();
    const verifyPayload = {
      Email: formValues.username,
      Password: formValues.password
    };

    // Step 1: Verify credentials
    this.http.post('https://stgmsapi.metacubes.net/user/api/users/verify-user-login', verifyPayload)
      .subscribe(
        (res: any) => {
          this.isSpinner = false;
          this.dissabledBtn = false;

          if (res.statusCode === 200 && res.payLoad?.length) {
            const userId = res.payLoad[0].userID;

            // Step 2: Deactivate account
            const deactivatePayload = { UserID: userId };
            this.http.post('https://stgmsapi.metacubes.net/user/api/users/deactivate-User-via-Id', deactivatePayload)
              .subscribe(
                (deleteRes: any) => {
                  if (deleteRes.statusCode === 200) {
                    this.toastr.success("Account deleted successfully");
                    this.credentialsVerified = true;

                    // Clear local storage and reset form
                    localStorage.removeItem("userId");
                    localStorage.removeItem("userName");
                    this.deletionForm.reset();
                  } else {
                    this.toastr.error("Failed to delete account");
                  }
                },
                (deleteErr) => {
                  console.error("Error deleting account", deleteErr);
                  this.toastr.error("Something went wrong during deletion");
                }
              );
          } else {
            this.showCredentialError = true;
            setTimeout(() => { this.showCredentialError = false; }, 6000);
            this.toastr.error("Invalid Username OR Password");
          }
        },
        (err) => {
          console.error("Error verifying credentials", err);
          this.isSpinner = false;
          this.toastr.error("Error in verification service");
        }
      );
  }


}
